import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import * as kid from "../dist/index.js";

const V = JSON.parse(readFileSync(new URL("../../test-vectors.json", import.meta.url), "utf8"));

const label = (v) => JSON.stringify(v);

test("exports", () => {
  for (const name of [
    "calculateKidMod10CheckDigit", "generateKidMod10", "validateKidMod10",
    "calculateKidMod11CheckDigit", "generateKidMod11", "validateKidMod11",
    "validateKid",
    "calculateOrgNumberCheckDigit", "generateOrgNumber", "validateOrgNumber", "formatOrgNumber",
    "calculateAccountNumberCheckDigit", "generateAccountNumber", "validateAccountNumber", "formatAccountNumber",
  ]) assert.equal(typeof kid[name], "function", name);
  assert.equal(kid.KID_MIN_LENGTH, 2);
  assert.equal(kid.KID_MAX_LENGTH, 25);
});

test("vectors: KID MOD10 check digit and generation", () => {
  for (const c of V.kidMod10CheckDigit) assert.equal(kid.calculateKidMod10CheckDigit(c.base), c.expected, label(c));
  for (const c of V.kidMod10Generate) assert.equal(kid.generateKidMod10(c.base), c.expected, label(c));
});

test("vectors: KID MOD10 validation", () => {
  for (const c of V.kidMod10Validate) assert.equal(kid.validateKidMod10(c.input), c.valid, label(c));
});

test("vectors: KID MOD11 check digit and generation", () => {
  for (const c of V.kidMod11CheckDigit) assert.equal(kid.calculateKidMod11CheckDigit(c.base), c.expected, label(c));
  for (const c of V.kidMod11Generate) {
    assert.equal(kid.generateKidMod11(c.base, { allowDash: c.allowDash }), c.expected, label(c));
  }
});

test("vectors: KID MOD11 validation", () => {
  for (const c of V.kidMod11Validate) {
    assert.equal(kid.validateKidMod11(c.input, { allowDash: c.allowDash }), c.valid, label(c));
  }
});

test("vectors: validateKid", () => {
  for (const c of V.kidValidate) {
    assert.deepEqual(kid.validateKid(c.input, { allowDash: c.allowDash }), c.expected, label(c));
  }
});

test("vectors: organisation number", () => {
  for (const c of V.orgNumberCheckDigit) assert.equal(kid.calculateOrgNumberCheckDigit(c.base), c.expected, label(c));
  for (const c of V.orgNumberGenerate) assert.equal(kid.generateOrgNumber(c.base), c.expected, label(c));
  for (const c of V.orgNumberValidate) assert.equal(kid.validateOrgNumber(c.input), c.valid, label(c));
  for (const c of V.orgNumberFormat) assert.equal(kid.formatOrgNumber(c.input), c.expected, label(c));
});

test("vectors: account number", () => {
  for (const c of V.accountNumberCheckDigit) assert.equal(kid.calculateAccountNumberCheckDigit(c.base), c.expected, label(c));
  for (const c of V.accountNumberGenerate) assert.equal(kid.generateAccountNumber(c.base), c.expected, label(c));
  for (const c of V.accountNumberValidate) assert.equal(kid.validateAccountNumber(c.input), c.valid, label(c));
  for (const c of V.accountNumberFormat) assert.equal(kid.formatAccountNumber(c.input), c.expected, label(c));
});

test("known published examples", () => {
  // Mastercard Payment Services examples, as quoted by lookuptax.com (snapshot 2026-12-11)
  assert.equal(kid.generateKidMod10("12345670112345"), "123456701123453");
  assert.equal(kid.generateKidMod11("12345670112345"), "123456701123458");
  assert.equal(kid.generateKidMod11("569"), "569-");
  assert.equal(kid.generateKidMod10("0000000567"), "00000005678");
  assert.equal(kid.generateKidMod11("0000000567"), "00000005673");
  // Brønnøysund Register Centre example
  assert.equal(kid.generateOrgNumber("12345678"), "123456785");
  assert.equal(kid.validateOrgNumber("974760673"), true);
  assert.equal(kid.validateOrgNumber("974761076"), true);
});

test("MOD11 weight cycle repeats 2,3,4,5,6,7", () => {
  // base "1234567": from the right 7*2 + 6*3 + 5*4 + 4*5 + 3*6 + 2*7 + 1*2 = 106
  // 106 % 11 = 7, 11 - 7 = 4
  assert.equal(kid.calculateKidMod11CheckDigit("1234567"), "4");
});

test("round trip: generated values validate", () => {
  for (let n = 1; n < 400; n++) {
    const base = String(n);
    const k10 = kid.generateKidMod10(base);
    assert.equal(kid.validateKidMod10(k10), true, k10);
    const k11 = kid.generateKidMod11(base);
    assert.equal(kid.validateKidMod11(k11), true, k11);
    if (k11.endsWith("-")) assert.equal(kid.validateKidMod11(k11, { allowDash: false }), false);
  }
  for (let n = 10000000; n < 10000300; n++) {
    const org = kid.generateOrgNumber(String(n));
    if (org === null) assert.equal(kid.calculateOrgNumberCheckDigit(String(n)), null);
    else assert.equal(kid.validateOrgNumber(org), true, org);
  }
  for (let n = 1000000000; n < 1000000300; n++) {
    const acc = kid.generateAccountNumber(String(n));
    if (acc !== null) {
      assert.equal(kid.validateAccountNumber(acc), true, acc);
      assert.equal(kid.validateAccountNumber(kid.formatAccountNumber(acc)), true, acc);
    }
  }
});

test("single digit errors are detected by MOD10", () => {
  const k = kid.generateKidMod10("123456789");
  for (let i = 0; i < k.length; i++) {
    for (let d = 0; d <= 9; d++) {
      if (String(d) === k[i]) continue;
      const altered = k.slice(0, i) + d + k.slice(i + 1);
      assert.equal(kid.validateKidMod10(altered), false, altered);
    }
  }
});

test("invalid types never throw", () => {
  const bad = [undefined, null, 123, 0, true, {}, [], () => 1, 10n];
  for (const b of bad) {
    assert.equal(kid.validateKidMod10(b), false);
    assert.equal(kid.validateKidMod11(b), false);
    assert.equal(kid.validateOrgNumber(b), false);
    assert.equal(kid.validateAccountNumber(b), false);
    assert.equal(kid.validateKid(b).valid, false);
    assert.equal(kid.generateKidMod10(b), null);
    assert.equal(kid.generateKidMod11(b), null);
    assert.equal(kid.generateOrgNumber(b), null);
    assert.equal(kid.generateAccountNumber(b), null);
    assert.equal(kid.formatOrgNumber(b), null);
    assert.equal(kid.formatAccountNumber(b), null);
    assert.equal(kid.calculateKidMod10CheckDigit(b), null);
    assert.equal(kid.calculateKidMod11CheckDigit(b), null);
    assert.equal(kid.calculateOrgNumberCheckDigit(b), null);
    assert.equal(kid.calculateAccountNumberCheckDigit(b), null);
  }
});

test("separators: whitespace removed, other punctuation rejected", () => {
  assert.equal(kid.validateKidMod10(" 4 5\t01 3\n"), true);
  assert.equal(kid.generateKidMod10(" 45 01 "), "45013");
  assert.equal(kid.validateAccountNumber("1000.00.00030"), kid.validateAccountNumber("10000000030"));
  assert.equal(kid.formatAccountNumber(" 1000 00 00030 "), "1000.00.00030");
  assert.equal(kid.validateOrgNumber("974\u00a0760\u00a0673"), true);
  assert.equal(kid.validateKidMod10("\uFF14\uFF15\uFF10\uFF11\uFF13"), false, "full-width digits rejected");
});
