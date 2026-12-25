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
export const KID_MIN_LENGTH = 2;
/** Longest accepted KID length, including the check digit (OCR field size). */
export const KID_MAX_LENGTH = 25;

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

const ORG_WEIGHTS = [3, 2, 7, 6, 5, 4, 3, 2];
const ACCOUNT_WEIGHTS = [5, 4, 3, 2, 7, 6, 5, 4, 3, 2];

function stripWhitespace(value: unknown): string | null {
  if (typeof value !== "string") return null;
  return value.replace(/\s+/g, "");
}

function isDigits(value: string): boolean {
  return /^[0-9]+$/.test(value);
}

/** MOD10 / Luhn check digit for a string of digits. */
function mod10CheckDigit(base: string): string {
  let sum = 0;
  let weight = 2;
  for (let i = base.length - 1; i >= 0; i--) {
    let product = (base.charCodeAt(i) - 48) * weight;
    if (product > 9) product -= 9;
    sum += product;
    weight = weight === 2 ? 1 : 2;
  }
  return String((10 - (sum % 10)) % 10);
}

/** MOD11 check character with weights 2,3,4,5,6,7 repeating from the right. Returns "-" when the remainder is 1. */
function kidMod11CheckDigit(base: string): string {
  let sum = 0;
  for (let i = 0; i < base.length; i++) {
    const digit = base.charCodeAt(base.length - 1 - i) - 48;
    sum += digit * (2 + (i % 6));
  }
  const remainder = sum % 11;
  if (remainder === 0) return "0";
  if (remainder === 1) return "-";
  return String(11 - remainder);
}

/** MOD11 check digit with fixed weights from the left. Returns null when the remainder is 1. */
function fixedWeightCheckDigit(base: string, weights: number[]): string | null {
  let sum = 0;
  for (let i = 0; i < weights.length; i++) {
    sum += (base.charCodeAt(i) - 48) * weights[i];
  }
  const remainder = sum % 11;
  if (remainder === 0) return "0";
  if (remainder === 1) return null;
  return String(11 - remainder);
}

function kidBase(base: unknown): string | null {
  const s = stripWhitespace(base);
  if (s === null || !isDigits(s)) return null;
  if (s.length < KID_MIN_LENGTH - 1 || s.length > KID_MAX_LENGTH - 1) return null;
  return s;
}

function allowDashOf(options: KidMod11Options | undefined): boolean {
  if (options === undefined || options === null) return true;
  return options.allowDash !== false;
}

// ---------------------------------------------------------------- KID MOD10

/** MOD10 (Luhn) check digit for a KID base (1-24 digits). Null for invalid input. */
export function calculateKidMod10CheckDigit(base: string): string | null {
  const b = kidBase(base);
  return b === null ? null : mod10CheckDigit(b);
}

/** KID = base + MOD10 check digit. Null for invalid input. */
export function generateKidMod10(base: string): string | null {
  const b = kidBase(base);
  return b === null ? null : b + mod10CheckDigit(b);
}

/** True when the KID (2-25 digits) has a correct MOD10 check digit. */
export function validateKidMod10(kid: string): boolean {
  const s = stripWhitespace(kid);
  if (s === null || !isDigits(s)) return false;
  if (s.length < KID_MIN_LENGTH || s.length > KID_MAX_LENGTH) return false;
  return mod10CheckDigit(s.slice(0, -1)) === s.slice(-1);
}

// ---------------------------------------------------------------- KID MOD11

/** MOD11 check character ("0"-"9" or "-") for a KID base (1-24 digits). Null for invalid input. */
export function calculateKidMod11CheckDigit(base: string): string | null {
  const b = kidBase(base);
  return b === null ? null : kidMod11CheckDigit(b);
}

/**
 * KID = base + MOD11 check character. Null for invalid input, and null when
 * the check character is "-" and options.allowDash is false.
 */
export function generateKidMod11(base: string, options?: KidMod11Options): string | null {
  const b = kidBase(base);
  if (b === null) return null;
  const check = kidMod11CheckDigit(b);
  if (check === "-" && !allowDashOf(options)) return null;
  return b + check;
}

/** True when the KID (2-25 characters) has a correct MOD11 check character. */
export function validateKidMod11(kid: string, options?: KidMod11Options): boolean {
  const s = stripWhitespace(kid);
  if (s === null) return false;
  if (s.length < KID_MIN_LENGTH || s.length > KID_MAX_LENGTH) return false;
  const body = s.slice(0, -1);
  const check = s.slice(-1);
  if (!isDigits(body)) return false;
  if (check === "-") {
    if (!allowDashOf(options)) return false;
  } else if (!isDigits(check)) {
    return false;
  }
  return kidMod11CheckDigit(body) === check;
}

// ---------------------------------------------------------------- KID any

/**
 * Checks a KID against both algorithms.
 * "valid" is true when MOD10 or MOD11 passes. A KID can pass both.
 */
export function validateKid(kid: string, options?: KidMod11Options): KidValidation {
  const normalized = stripWhitespace(kid);
  const mod10 = validateKidMod10(kid);
  const mod11 = validateKidMod11(kid, options);
  return { valid: mod10 || mod11, mod10, mod11, normalized };
}

// ------------------------------------------------------- Organisation number

function orgBase(base: unknown): string | null {
  const s = stripWhitespace(base);
  if (s === null || !isDigits(s) || s.length !== 8) return null;
  return s;
}

/** MOD11 check digit for an 8-digit organisation number base. Null for invalid input or remainder 1. */
export function calculateOrgNumberCheckDigit(base: string): string | null {
  const b = orgBase(base);
  return b === null ? null : fixedWeightCheckDigit(b, ORG_WEIGHTS);
}

/** Organisation number = 8-digit base + check digit. Null for invalid input or remainder 1. */
export function generateOrgNumber(base: string): string | null {
  const b = orgBase(base);
  if (b === null) return null;
  const check = fixedWeightCheckDigit(b, ORG_WEIGHTS);
  return check === null ? null : b + check;
}

function normalizeOrg(value: unknown): string | null {
  const s = stripWhitespace(value);
  if (s === null || !isDigits(s) || s.length !== 9) return null;
  return s;
}

/** True when the value is 9 digits with a correct MOD11 check digit. Does not check registration. */
export function validateOrgNumber(orgNumber: string): boolean {
  const s = normalizeOrg(orgNumber);
  if (s === null) return false;
  const check = fixedWeightCheckDigit(s.slice(0, 8), ORG_WEIGHTS);
  return check !== null && check === s.slice(8);
}

/** Formats 9 digits as "XXX XXX XXX" (checksum not required). Null otherwise. */
export function formatOrgNumber(orgNumber: string): string | null {
  const s = normalizeOrg(orgNumber);
  if (s === null) return null;
  return s.slice(0, 3) + " " + s.slice(3, 6) + " " + s.slice(6);
}

// ------------------------------------------------------------ Account number

function stripAccount(value: unknown): string | null {
  const s = stripWhitespace(value);
  if (s === null) return null;
  return s.replace(/\./g, "");
}

function accountBase(base: unknown): string | null {
  const s = stripAccount(base);
  if (s === null || !isDigits(s) || s.length !== 10) return null;
  return s;
}

/** MOD11 check digit for a 10-digit account number base. Null for invalid input or remainder 1. */
export function calculateAccountNumberCheckDigit(base: string): string | null {
  const b = accountBase(base);
  return b === null ? null : fixedWeightCheckDigit(b, ACCOUNT_WEIGHTS);
}

/** Account number = 10-digit base + check digit. Null for invalid input or remainder 1. */
export function generateAccountNumber(base: string): string | null {
  const b = accountBase(base);
  if (b === null) return null;
  const check = fixedWeightCheckDigit(b, ACCOUNT_WEIGHTS);
  return check === null ? null : b + check;
}

function normalizeAccount(value: unknown): string | null {
  const s = stripAccount(value);
  if (s === null || !isDigits(s) || s.length !== 11) return null;
  return s;
}

/** True when the value is 11 digits with a correct MOD11 check digit. */
export function validateAccountNumber(accountNumber: string): boolean {
  const s = normalizeAccount(accountNumber);
  if (s === null) return false;
  const check = fixedWeightCheckDigit(s.slice(0, 10), ACCOUNT_WEIGHTS);
  return check !== null && check === s.slice(10);
}

/** Formats 11 digits as "XXXX.XX.XXXXX" (checksum not required). Null otherwise. */
export function formatAccountNumber(accountNumber: string): string | null {
  const s = normalizeAccount(accountNumber);
  if (s === null) return null;
  return s.slice(0, 4) + "." + s.slice(4, 6) + "." + s.slice(6);
}
