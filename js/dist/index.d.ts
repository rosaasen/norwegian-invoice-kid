/**
 * norwegian-invoice-kid
 *
 * Zero-dependency generation, validation and formatting of Norwegian
 * KID numbers (MOD10/Luhn and MOD11), organisation numbers (MOD11) and
 * bank account numbers (MOD11).
 *
 * Input handling (applies to every function):
 * - Only strings are accepted. Any other type is treated as invalid input
 *   (numbers are rejected because leading zeros would already be lost).
 * - All Unicode whitespace is removed before checking, so
 *   "974 760 673" and "974\u00a0760\u00a0673" are accepted.
 * - Account numbers may additionally contain "." as a separator
 *   ("1234.56.78903").
 * - Other characters are never stripped; they make the input invalid.
 * - Validation functions never throw: invalid input returns false.
 * - Calculation, generation and formatting functions return null for
 *   invalid input or when no valid check digit exists.
 *
 * MIT License, Copyright (c) 2026 ROSÅSEN AS
 */
/** Shortest accepted KID length, including the check digit. */
export declare const KID_MIN_LENGTH = 2;
/** Longest accepted KID length, including the check digit (OCR field size). */
export declare const KID_MAX_LENGTH = 25;
export interface KidMod11Options {
    /**
     * Whether a trailing "-" (MOD11 check character when the remainder is 1)
     * is accepted. Default: true.
     */
    allowDash?: boolean;
}
export interface KidValidation {
    /** True when the input is a structurally valid KID that passes MOD10 and/or MOD11. */
    valid: boolean;
    /** True when the KID passes the MOD10 (Luhn) check. */
    mod10: boolean;
    /** True when the KID passes the MOD11 check. */
    mod11: boolean;
    /** Input with whitespace removed, or null when the input is not a string. */
    normalized: string | null;
}
/** MOD10 (Luhn) check digit for a KID base (1-24 digits). Null for invalid input. */
export declare function calculateKidMod10CheckDigit(base: string): string | null;
/** KID = base + MOD10 check digit. Null for invalid input. */
export declare function generateKidMod10(base: string): string | null;
/** True when the KID (2-25 digits) has a correct MOD10 check digit. */
export declare function validateKidMod10(kid: string): boolean;
/** MOD11 check character ("0"-"9" or "-") for a KID base (1-24 digits). Null for invalid input. */
export declare function calculateKidMod11CheckDigit(base: string): string | null;
/**
 * KID = base + MOD11 check character. Null for invalid input, and null when
 * the check character is "-" and options.allowDash is false.
 */
export declare function generateKidMod11(base: string, options?: KidMod11Options): string | null;
/** True when the KID (2-25 characters) has a correct MOD11 check character. */
export declare function validateKidMod11(kid: string, options?: KidMod11Options): boolean;
/**
 * Checks a KID against both algorithms.
 * "valid" is true when MOD10 or MOD11 passes. A KID can pass both.
 */
export declare function validateKid(kid: string, options?: KidMod11Options): KidValidation;
/** MOD11 check digit for an 8-digit organisation number base. Null for invalid input or remainder 1. */
export declare function calculateOrgNumberCheckDigit(base: string): string | null;
/** Organisation number = 8-digit base + check digit. Null for invalid input or remainder 1. */
export declare function generateOrgNumber(base: string): string | null;
/** True when the value is 9 digits with a correct MOD11 check digit. Does not check registration. */
export declare function validateOrgNumber(orgNumber: string): boolean;
/** Formats 9 digits as "XXX XXX XXX" (checksum not required). Null otherwise. */
export declare function formatOrgNumber(orgNumber: string): string | null;
/** MOD11 check digit for a 10-digit account number base. Null for invalid input or remainder 1. */
export declare function calculateAccountNumberCheckDigit(base: string): string | null;
/** Account number = 10-digit base + check digit. Null for invalid input or remainder 1. */
export declare function generateAccountNumber(base: string): string | null;
/** True when the value is 11 digits with a correct MOD11 check digit. */
export declare function validateAccountNumber(accountNumber: string): boolean;
/** Formats 11 digits as "XXXX.XX.XXXXX" (checksum not required). Null otherwise. */
export declare function formatAccountNumber(accountNumber: string): string | null;
