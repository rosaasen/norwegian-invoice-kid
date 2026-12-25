# norwegian-invoice-kid

Zero-dependency libraries for Norwegian **KID numbers** (MOD10/Luhn and MOD11), **organisation numbers** (MOD11) and **bank account numbers** (MOD11). Generation, validation and formatting, with the same API in TypeScript/JavaScript and Python.

Live demo: https://rosaasen.github.io/norwegian-invoice-kid/

## Install and use

### TypeScript / JavaScript

The package has no runtime dependencies. `js/dist` contains compiled ESM and type declarations.

```js
import {
  generateKidMod10,
  generateKidMod11,
  validateKid,
  validateOrgNumber,
  formatOrgNumber,
  validateAccountNumber,
  formatAccountNumber,
} from "./js/dist/index.js";

generateKidMod10("12345670112345"); // "123456701123453"
generateKidMod11("569");           // "569-"
validateKid("123456701123458");    // { valid: true, mod10: false, mod11: true, normalized: "123456701123458" }
validateOrgNumber("974 760 673");  // true
formatOrgNumber("974760673");      // "974 760 673"
formatAccountNumber("12345678903"); // "1234.56.78903"
```

From a clone:

```sh
node --test js/test/*.test.mjs
```

### Python

```sh
pip install ./python
```

```python
from norwegian_invoice_kid import (
    generate_kid_mod10,
    generate_kid_mod11,
    validate_kid,
    validate_org_number,
    format_org_number,
    format_account_number,
)

generate_kid_mod10("12345670112345")  # "123456701123453"
generate_kid_mod11("569")            # "569-"
validate_kid("123456701123458")      # {"valid": True, "mod10": False, "mod11": True, "normalized": "123456701123458"}
validate_org_number("974 760 673")   # True
format_org_number("974760673")       # "974 760 673"
format_account_number("12345678903") # "1234.56.78903"
```

```sh
python3 -m unittest discover -s python/tests -v
```

## API

| TypeScript / JavaScript | Python | Result |
| --- | --- | --- |
| `calculateKidMod10CheckDigit(base)` | `calculate_kid_mod10_check_digit(base)` | check digit, or `null`/`None` |
| `generateKidMod10(base)` | `generate_kid_mod10(base)` | KID, or `null`/`None` |
| `validateKidMod10(kid)` | `validate_kid_mod10(kid)` | boolean |
| `calculateKidMod11CheckDigit(base)` | `calculate_kid_mod11_check_digit(base)` | `"0"`–`"9"` or `"-"`, or `null`/`None` |
| `generateKidMod11(base, options?)` | `generate_kid_mod11(base, allow_dash=True)` | KID, or `null`/`None` |
| `validateKidMod11(kid, options?)` | `validate_kid_mod11(kid, allow_dash=True)` | boolean |
| `validateKid(kid, options?)` | `validate_kid(kid, allow_dash=True)` | `{ valid, mod10, mod11, normalized }` |
| `calculateOrgNumberCheckDigit(base)` | `calculate_org_number_check_digit(base)` | check digit, or `null`/`None` |
| `generateOrgNumber(base)` | `generate_org_number(base)` | 9 digits, or `null`/`None` |
| `validateOrgNumber(orgNumber)` | `validate_org_number(org_number)` | boolean |
| `formatOrgNumber(orgNumber)` | `format_org_number(org_number)` | `"XXX XXX XXX"`, or `null`/`None` |
| `calculateAccountNumberCheckDigit(base)` | `calculate_account_number_check_digit(base)` | check digit, or `null`/`None` |
| `generateAccountNumber(base)` | `generate_account_number(base)` | 11 digits, or `null`/`None` |
| `validateAccountNumber(accountNumber)` | `validate_account_number(account_number)` | boolean |
| `formatAccountNumber(accountNumber)` | `format_account_number(account_number)` | `"XXXX.XX.XXXXX"`, or `null`/`None` |

`options.allowDash` (Python: `allow_dash`) defaults to `true`. Set it to `false` to reject a MOD11 KID whose check character is `"-"`, and to make generation return `null`/`None` in that case.

### Input handling

- Only strings are accepted. Other types are invalid; numbers are rejected because leading zeros would already be lost.
- Unicode whitespace is removed before checking.
- Account numbers may also contain `.` as a separator (`1234.56.78903`).
- Any other character makes the input invalid.
- Validation functions never throw and return `false` for invalid input.
- Calculation, generation and formatting return `null`/`None` for invalid input, and when no valid check digit exists (organisation and account numbers with remainder 1).
- Formatting checks length and characters, not the check digit.

## Algorithms

**KID.** The last character is a check digit. This library accepts a total length of 2–25 characters, including the check digit. Mastercard Payment Services describes KID lengths of 4–25 in payment agreements, and the OCR field is 25 characters. A KID base is therefore 1–24 digits.

- **MOD10 (Luhn).** Multiply the base digits by 2, 1, 2, 1 … from the right, and add the digits of each product. The check digit is `(10 − sum mod 10) mod 10`.
- **MOD11.** Multiply the base digits by 2, 3, 4, 5, 6, 7, repeating, from the right. Let `r = sum mod 11`. The check digit is `0` when `r = 0`, `"-"` when `r = 1`, otherwise `11 − r`.

**Organisation number.** 9 digits. The first 8 digits are multiplied by 3, 2, 7, 6, 5, 4, 3, 2. Remainder 0 gives check digit 0; remainder 1 means the number is not valid. A valid check digit does not mean the organisation is registered. Reference: [Brønnøysund Register Centre](https://www.brreg.no/en/about-us-2/our-registers/about-the-central-coordinating-register-for-legal-entities-ccr/about-the-organisation-number/).

**Account number.** 11 digits. The first 10 digits are multiplied by 5, 4, 3, 2, 7, 6, 5, 4, 3, 2. Remainder 0 gives check digit 0; remainder 1 means the number is not valid.

`test-vectors.json` is shared by both test suites. It includes the published examples `12345670112345` → MOD10 `3`, MOD11 `8`, and `569` → MOD11 `569-`, plus the public organisation numbers of the Brønnøysund Register Centre (`974760673`) and the Norwegian Tax Administration (`974761076`). Other numbers are synthetic.

## Demo

`docs/` is a static page with no external dependencies, intended for GitHub Pages (`docs/` as the source folder).

## License

MIT © 2026 ROSÅSEN AS. See [LICENSE](LICENSE).
