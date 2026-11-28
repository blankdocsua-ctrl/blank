export type IbanIssue = "empty" | "chars" | "country" | "length" | "checksum" | null;

export type IbanResult = {
  ok: boolean;
  normalized: string;
  formatted: string;
  country: string;
  expectedLength: number | null;
  issue: IbanIssue;
};

const IBAN_LENGTHS: Record<string, number> = {
  UA: 29,
  AT: 20,
  BE: 16,
  BG: 22,
  CH: 21,
  CZ: 24,
  DE: 22,
  EE: 20,
  ES: 24,
  FR: 27,
  GB: 22,
  GE: 22,
  HU: 28,
  IT: 27,
  LT: 20,
  LV: 21,
  MD: 24,
  NL: 18,
  PL: 28,
  RO: 24,
  SK: 24,
  TR: 26,
};

export function normalizeIban(value: string): string {
  return value.replace(/[^a-zA-Z0-9]/g, "").toUpperCase();
}

export function formatIban(value: string): string {
  return normalizeIban(value).replace(/(.{4})/g, "$1 ").trim();
}

export function maskIban(value: string): string {
  const normalized = normalizeIban(value);
  if (normalized.length <= 8) return normalized.replace(/[A-Z0-9]/g, "•");
  const hidden = normalized.slice(0, -4).replace(/[A-Z0-9]/g, "•");
  return formatIban(`${hidden}${normalized.slice(-4)}`);
}

function mod97(value: string): number {
  let remainder = 0;
  for (const char of value) {
    const code = char >= "A" && char <= "Z" ? String(char.charCodeAt(0) - 55) : char;
    for (const digit of code) remainder = (remainder * 10 + Number(digit)) % 97;
  }
  return remainder;
}

export function checkIban(value: string): IbanResult {
  const normalized = normalizeIban(value);
  const country = normalized.slice(0, 2);
  const expectedLength = IBAN_LENGTHS[country] ?? null;
  const formatted = formatIban(normalized);
  const base = { normalized, formatted, country, expectedLength };
  if (!normalized) return { ...base, ok: false, issue: "empty" };
  if (!/^[A-Z]{2}[0-9]{2}[A-Z0-9]+$/.test(normalized)) {
    return { ...base, ok: false, issue: "chars" };
  }
  if (country !== "UA") return { ...base, ok: false, issue: "country" };
  if (!expectedLength) return { ...base, ok: false, issue: "country" };
  if (normalized.length !== expectedLength) return { ...base, ok: false, issue: "length" };
  if (mod97(`${normalized.slice(4)}${normalized.slice(0, 4)}`) !== 1) {
    return { ...base, ok: false, issue: "checksum" };
  }
  return { ...base, ok: true, issue: null };
}

export type CardSystem = "visa" | "mastercard" | "amex" | "discover" | "jcb" | "unknown";

export function normalizeCard(value: string): string {
  return value.replace(/\D/g, "").slice(0, 19);
}

export function formatCard(value: string): string {
  return normalizeCard(value).replace(/(.{4})/g, "$1 ").trim();
}

export function maskCard(value: string): string {
  const digits = normalizeCard(value);
  if (!digits) return "";
  const visible = digits.slice(-4);
  const hiddenLength = Math.max(0, digits.length - 4);
  const hidden = "•".repeat(hiddenLength);
  return formatCard(hidden + visible);
}

export function luhnCheck(value: string): boolean {
  const digits = normalizeCard(value);
  if (digits.length < 12) return false;
  let sum = 0;
  let double = false;
  for (let index = digits.length - 1; index >= 0; index -= 1) {
    let digit = Number(digits[index]);
    if (double) {
      digit *= 2;
      if (digit > 9) digit -= 9;
    }
    sum += digit;
    double = !double;
  }
  return sum % 10 === 0;
}

export function detectCardSystem(value: string): CardSystem {
  const digits = normalizeCard(value);
  if (!digits) return "unknown";
  if (/^4/.test(digits)) return "visa";
  if (/^(5[1-5]|2(2[2-9]|[3-6]\d|7[01]|720))/.test(digits)) return "mastercard";
  if (/^3[47]/.test(digits)) return "amex";
  if (/^(6011|65|64[4-9]|622(12[6-9]|1[3-9]\d|[2-8]\d{2}|9[01]\d|92[0-5]))/.test(digits)) return "discover";
  if (/^35(2[89]|[3-8]\d)/.test(digits)) return "jcb";
  return "unknown";
}

export function cardLengthFor(system: CardSystem): number[] {
  if (system === "amex") return [15];
  if (system === "visa") return [13, 16, 19];
  if (system === "mastercard") return [16];
  if (system === "discover" || system === "jcb") return [16, 19];
  return [16, 19];
}

export type CardResult = {
  ok: boolean;
  digits: string;
  system: CardSystem;
  luhn: boolean;
  lengthOk: boolean;
};

export function checkCard(value: string): CardResult {
  const digits = normalizeCard(value);
  const system = detectCardSystem(digits);
  const lengthOk = cardLengthFor(system).includes(digits.length);
  const luhn = luhnCheck(digits);
  return { ok: lengthOk && luhn, digits, system, luhn, lengthOk };
}
