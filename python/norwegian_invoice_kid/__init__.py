"""Norwegian KID, organisation number and bank account number utilities.

Zero-dependency generation, validation and formatting of Norwegian
KID numbers (MOD10/Luhn and MOD11), organisation numbers (MOD11) and
bank account numbers (MOD11).

Input handling (applies to every function):

* Only ``str`` is accepted. Any other type is treated as invalid input
  (numbers are rejected because leading zeros would already be lost).
* All Unicode whitespace is removed before checking, so
  `"974 760 673"` is accepted.
* Account numbers may additionally contain `"."` as a separator
  (`"1234.56.78903"`).
* Other characters are never stripped; they make the input invalid.
* Validation functions never raise: invalid input returns ``False``.
* Calculation, generation and formatting functions return ``None`` for
  invalid input or when no valid check digit exists.

MIT License, Copyright (c) 2026 ROSÅSEN AS
"""

from __future__ import annotations

import re
from typing import Any, Dict, Optional

__all__ = [
    "KID_MIN_LENGTH",
    "KID_MAX_LENGTH",
    "calculate_kid_mod10_check_digit",
    "generate_kid_mod10",
    "validate_kid_mod10",
    "calculate_kid_mod11_check_digit",
    "generate_kid_mod11",
    "validate_kid_mod11",
    "validate_kid",
    "calculate_org_number_check_digit",
    "generate_org_number",
    "validate_org_number",
    "format_org_number",
    "calculate_account_number_check_digit",
    "generate_account_number",
    "validate_account_number",
    "format_account_number",
]

__version__ = "1.0.0"

#: Shortest accepted KID length, including the check digit.
KID_MIN_LENGTH = 2
#: Longest accepted KID length, including the check digit (OCR field size).
KID_MAX_LENGTH = 25

_ORG_WEIGHTS = (3, 2, 7, 6, 5, 4, 3, 2)
_ACCOUNT_WEIGHTS = (5, 4, 3, 2, 7, 6, 5, 4, 3, 2)
_DIGITS = re.compile(r"[0-9]+")
_WHITESPACE = re.compile(r"\s+")


def _strip_whitespace(value: Any) -> Optional[str]:
    if not isinstance(value, str):
        return None
    return _WHITESPACE.sub("", value)


def _is_digits(value: str) -> bool:
    return _DIGITS.fullmatch(value) is not None


def _mod10_check_digit(base: str) -> str:
    total = 0
    weight = 2
    for ch in reversed(base):
        product = int(ch) * weight
        if product > 9:
            product -= 9
        total += product
        weight = 1 if weight == 2 else 2
    return str((10 - total % 10) % 10)


def _kid_mod11_check_digit(base: str) -> str:
    total = sum(int(ch) * (2 + i % 6) for i, ch in enumerate(reversed(base)))
    remainder = total % 11
    if remainder == 0:
        return "0"
    if remainder == 1:
        return "-"
    return str(11 - remainder)


def _fixed_weight_check_digit(base: str, weights: Any) -> Optional[str]:
    remainder = sum(int(ch) * w for ch, w in zip(base, weights)) % 11
    if remainder == 0:
        return "0"
    if remainder == 1:
        return None
    return str(11 - remainder)


def _kid_base(base: Any) -> Optional[str]:
    s = _strip_whitespace(base)
    if s is None or not _is_digits(s):
        return None
    if len(s) < KID_MIN_LENGTH - 1 or len(s) > KID_MAX_LENGTH - 1:
        return None
    return s


# ----------------------------------------------------------------- KID MOD10

def calculate_kid_mod10_check_digit(base: str) -> Optional[str]:
    """MOD10 (Luhn) check digit for a KID base (1-24 digits), or ``None``."""
    b = _kid_base(base)
    return None if b is None else _mod10_check_digit(b)


def generate_kid_mod10(base: str) -> Optional[str]:
    """KID = base + MOD10 check digit, or ``None`` for invalid input."""
    b = _kid_base(base)
    return None if b is None else b + _mod10_check_digit(b)


def validate_kid_mod10(kid: str) -> bool:
    """True when the KID (2-25 digits) has a correct MOD10 check digit."""
    s = _strip_whitespace(kid)
    if s is None or not _is_digits(s):
        return False
    if len(s) < KID_MIN_LENGTH or len(s) > KID_MAX_LENGTH:
        return False
    return _mod10_check_digit(s[:-1]) == s[-1]


# ----------------------------------------------------------------- KID MOD11

def calculate_kid_mod11_check_digit(base: str) -> Optional[str]:
    """MOD11 check character ("0"-"9" or "-") for a KID base, or ``None``."""
    b = _kid_base(base)
    return None if b is None else _kid_mod11_check_digit(b)


def generate_kid_mod11(base: str, allow_dash: bool = True) -> Optional[str]:
    """KID = base + MOD11 check character.

    Returns ``None`` for invalid input, and ``None`` when the check
    character is `"-"` and ``allow_dash`` is ``False``.
    """
    b = _kid_base(base)
    if b is None:
        return None
    check = _kid_mod11_check_digit(b)
    if check == "-" and not allow_dash:
        return None
    return b + check


def validate_kid_mod11(kid: str, allow_dash: bool = True) -> bool:
    """True when the KID (2-25 characters) has a correct MOD11 check character."""
    s = _strip_whitespace(kid)
    if s is None:
        return False
    if len(s) < KID_MIN_LENGTH or len(s) > KID_MAX_LENGTH:
        return False
    body, check = s[:-1], s[-1]
    if not _is_digits(body):
        return False
    if check == "-":
        if not allow_dash:
            return False
    elif not _is_digits(check):
        return False
    return _kid_mod11_check_digit(body) == check


# ------------------------------------------------------------------- KID any

def validate_kid(kid: str, allow_dash: bool = True) -> Dict[str, Any]:
    """Check a KID against both algorithms.

    Returns a dict with ``valid`` (MOD10 or MOD11 passes), ``mod10``,
    ``mod11`` and ``normalized`` (whitespace removed, or ``None`` when the
    input is not a string).
    """
    mod10 = validate_kid_mod10(kid)
    mod11 = validate_kid_mod11(kid, allow_dash)
    return {
        "valid": mod10 or mod11,
        "mod10": mod10,
        "mod11": mod11,
        "normalized": _strip_whitespace(kid),
    }


# -------------------------------------------------------- Organisation number

def _org_base(base: Any) -> Optional[str]:
    s = _strip_whitespace(base)
    if s is None or not _is_digits(s) or len(s) != 8:
        return None
    return s


def calculate_org_number_check_digit(base: str) -> Optional[str]:
    """MOD11 check digit for an 8-digit base, or ``None`` (invalid or remainder 1)."""
    b = _org_base(base)
    return None if b is None else _fixed_weight_check_digit(b, _ORG_WEIGHTS)


def generate_org_number(base: str) -> Optional[str]:
    """Organisation number = 8-digit base + check digit, or ``None``."""
    b = _org_base(base)
    if b is None:
        return None
    check = _fixed_weight_check_digit(b, _ORG_WEIGHTS)
    return None if check is None else b + check


def _normalize_org(value: Any) -> Optional[str]:
    s = _strip_whitespace(value)
    if s is None or not _is_digits(s) or len(s) != 9:
        return None
    return s


def validate_org_number(org_number: str) -> bool:
    """True when the value is 9 digits with a correct MOD11 check digit.

    A valid checksum does not mean the number is registered.
    """
    s = _normalize_org(org_number)
    if s is None:
        return False
    check = _fixed_weight_check_digit(s[:8], _ORG_WEIGHTS)
    return check is not None and check == s[8]


def format_org_number(org_number: str) -> Optional[str]:
    """Format 9 digits as `"XXX XXX XXX"` (checksum not required), or ``None``."""
    s = _normalize_org(org_number)
    if s is None:
        return None
    return s[:3] + " " + s[3:6] + " " + s[6:]


# ------------------------------------------------------------- Account number

def _strip_account(value: Any) -> Optional[str]:
    s = _strip_whitespace(value)
    return None if s is None else s.replace(".", "")


def _account_base(base: Any) -> Optional[str]:
    s = _strip_account(base)
    if s is None or not _is_digits(s) or len(s) != 10:
        return None
    return s


def calculate_account_number_check_digit(base: str) -> Optional[str]:
    """MOD11 check digit for a 10-digit base, or ``None`` (invalid or remainder 1)."""
    b = _account_base(base)
    return None if b is None else _fixed_weight_check_digit(b, _ACCOUNT_WEIGHTS)


def generate_account_number(base: str) -> Optional[str]:
    """Account number = 10-digit base + check digit, or ``None``."""
    b = _account_base(base)
    if b is None:
        return None
    check = _fixed_weight_check_digit(b, _ACCOUNT_WEIGHTS)
    return None if check is None else b + check


def _normalize_account(value: Any) -> Optional[str]:
    s = _strip_account(value)
    if s is None or not _is_digits(s) or len(s) != 11:
        return None
    return s


def validate_account_number(account_number: str) -> bool:
    """True when the value is 11 digits with a correct MOD11 check digit."""
    s = _normalize_account(account_number)
    if s is None:
        return False
    check = _fixed_weight_check_digit(s[:10], _ACCOUNT_WEIGHTS)
    return check is not None and check == s[10]


def format_account_number(account_number: str) -> Optional[str]:
    """Format 11 digits as `"XXXX.XX.XXXXX"` (checksum not required), or ``None``."""
    s = _normalize_account(account_number)
    if s is None:
        return None
    return s[:4] + "." + s[4:6] + "." + s[6:]
