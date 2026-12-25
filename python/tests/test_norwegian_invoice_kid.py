"""Tests for norwegian_invoice_kid: own cases plus the shared test-vectors.json."""

import json
import os
import sys
import unittest

HERE = os.path.dirname(os.path.abspath(__file__))
PYTHON_DIR = os.path.dirname(HERE)
REPO_ROOT = os.path.dirname(PYTHON_DIR)
sys.path.insert(0, PYTHON_DIR)

import norwegian_invoice_kid as kid  # noqa: E402

with open(os.path.join(REPO_ROOT, "test-vectors.json"), encoding="utf-8") as fh:
    V = json.load(fh)


class ApiTests(unittest.TestCase):
    def test_exports(self):
        for name in kid.__all__:
            self.assertTrue(hasattr(kid, name), name)
        self.assertEqual(kid.KID_MIN_LENGTH, 2)
        self.assertEqual(kid.KID_MAX_LENGTH, 25)


class KidMod10VectorTests(unittest.TestCase):
    def test_check_digit(self):
        for c in V["kidMod10CheckDigit"]:
            with self.subTest(c=c):
                self.assertEqual(kid.calculate_kid_mod10_check_digit(c["base"]), c["expected"])

    def test_generate(self):
        for c in V["kidMod10Generate"]:
            with self.subTest(c=c):
                self.assertEqual(kid.generate_kid_mod10(c["base"]), c["expected"])

    def test_validate(self):
        for c in V["kidMod10Validate"]:
            with self.subTest(c=c):
                self.assertIs(kid.validate_kid_mod10(c["input"]), c["valid"])


class KidMod11VectorTests(unittest.TestCase):
    def test_check_digit(self):
        for c in V["kidMod11CheckDigit"]:
            with self.subTest(c=c):
                self.assertEqual(kid.calculate_kid_mod11_check_digit(c["base"]), c["expected"])

    def test_generate(self):
        for c in V["kidMod11Generate"]:
            with self.subTest(c=c):
                self.assertEqual(kid.generate_kid_mod11(c["base"], allow_dash=c["allowDash"]), c["expected"])

    def test_validate(self):
        for c in V["kidMod11Validate"]:
            with self.subTest(c=c):
                self.assertIs(kid.validate_kid_mod11(c["input"], allow_dash=c["allowDash"]), c["valid"])


class KidVectorTests(unittest.TestCase):
    def test_validate_kid(self):
        for c in V["kidValidate"]:
            with self.subTest(c=c):
                self.assertEqual(kid.validate_kid(c["input"], allow_dash=c["allowDash"]), c["expected"])


class OrgNumberVectorTests(unittest.TestCase):
    def test_check_digit(self):
        for c in V["orgNumberCheckDigit"]:
            with self.subTest(c=c):
                self.assertEqual(kid.calculate_org_number_check_digit(c["base"]), c["expected"])

    def test_generate(self):
        for c in V["orgNumberGenerate"]:
            with self.subTest(c=c):
                self.assertEqual(kid.generate_org_number(c["base"]), c["expected"])

    def test_validate(self):
        for c in V["orgNumberValidate"]:
            with self.subTest(c=c):
                self.assertIs(kid.validate_org_number(c["input"]), c["valid"])

    def test_format(self):
        for c in V["orgNumberFormat"]:
            with self.subTest(c=c):
                self.assertEqual(kid.format_org_number(c["input"]), c["expected"])


class AccountNumberVectorTests(unittest.TestCase):
    def test_check_digit(self):
        for c in V["accountNumberCheckDigit"]:
            with self.subTest(c=c):
                self.assertEqual(kid.calculate_account_number_check_digit(c["base"]), c["expected"])

    def test_generate(self):
        for c in V["accountNumberGenerate"]:
            with self.subTest(c=c):
                self.assertEqual(kid.generate_account_number(c["base"]), c["expected"])

    def test_validate(self):
        for c in V["accountNumberValidate"]:
            with self.subTest(c=c):
                self.assertIs(kid.validate_account_number(c["input"]), c["valid"])

    def test_format(self):
        for c in V["accountNumberFormat"]:
            with self.subTest(c=c):
                self.assertEqual(kid.format_account_number(c["input"]), c["expected"])


class PublishedExampleTests(unittest.TestCase):
    def test_mps_examples(self):
        self.assertEqual(kid.generate_kid_mod10("12345670112345"), "123456701123453")
        self.assertEqual(kid.generate_kid_mod11("12345670112345"), "123456701123458")
        self.assertEqual(kid.generate_kid_mod11("569"), "569-")
        self.assertEqual(kid.generate_kid_mod10("0000000567"), "00000005678")
        self.assertEqual(kid.generate_kid_mod11("0000000567"), "00000005673")

    def test_brreg_example(self):
        self.assertEqual(kid.generate_org_number("12345678"), "123456785")
        self.assertTrue(kid.validate_org_number("974760673"))
        self.assertTrue(kid.validate_org_number("974761076"))

    def test_mod11_weight_cycle(self):
        # 7*2 + 6*3 + 5*4 + 4*5 + 3*6 + 2*7 + 1*2 = 106; 106 % 11 = 7; 11 - 7 = 4
        self.assertEqual(kid.calculate_kid_mod11_check_digit("1234567"), "4")


class PropertyTests(unittest.TestCase):
    def test_round_trip(self):
        for n in range(1, 400):
            base = str(n)
            self.assertTrue(kid.validate_kid_mod10(kid.generate_kid_mod10(base)))
            k11 = kid.generate_kid_mod11(base)
            self.assertTrue(kid.validate_kid_mod11(k11))
            if k11.endswith("-"):
                self.assertFalse(kid.validate_kid_mod11(k11, allow_dash=False))
        for n in range(10000000, 10000300):
            org = kid.generate_org_number(str(n))
            if org is None:
                self.assertIsNone(kid.calculate_org_number_check_digit(str(n)))
            else:
                self.assertTrue(kid.validate_org_number(org))
        for n in range(1000000000, 1000000300):
            acc = kid.generate_account_number(str(n))
            if acc is not None:
                self.assertTrue(kid.validate_account_number(acc))
                self.assertTrue(kid.validate_account_number(kid.format_account_number(acc)))

    def test_single_digit_errors_detected_by_mod10(self):
        k = kid.generate_kid_mod10("123456789")
        for i in range(len(k)):
            for d in "0123456789":
                if d == k[i]:
                    continue
                altered = k[:i] + d + k[i + 1:]
                self.assertFalse(kid.validate_kid_mod10(altered), altered)

    def test_invalid_types_never_raise(self):
        for bad in (None, 123, 0, True, {}, [], (), 1.5, b"45013"):
            self.assertFalse(kid.validate_kid_mod10(bad))
            self.assertFalse(kid.validate_kid_mod11(bad))
            self.assertFalse(kid.validate_org_number(bad))
            self.assertFalse(kid.validate_account_number(bad))
            self.assertFalse(kid.validate_kid(bad)["valid"])
            for fn in (
                kid.generate_kid_mod10, kid.generate_kid_mod11,
                kid.generate_org_number, kid.generate_account_number,
                kid.format_org_number, kid.format_account_number,
                kid.calculate_kid_mod10_check_digit, kid.calculate_kid_mod11_check_digit,
                kid.calculate_org_number_check_digit, kid.calculate_account_number_check_digit,
            ):
                self.assertIsNone(fn(bad))

    def test_separators(self):
        self.assertTrue(kid.validate_kid_mod10(" 4 5\t01 3\n"))
        self.assertEqual(kid.generate_kid_mod10(" 45 01 "), "45013")
        self.assertEqual(
            kid.validate_account_number("1000.00.00030"),
            kid.validate_account_number("10000000030"),
        )
        self.assertEqual(kid.format_account_number(" 1000 00 00030 "), "1000.00.00030")
        self.assertTrue(kid.validate_org_number("974\u00a0760\u00a0673"))
        self.assertFalse(kid.validate_kid_mod10("\uff14\uff15\uff10\uff11\uff13"))


if __name__ == "__main__":
    unittest.main()
