export type PasswordOptions = {
  length: number;
  uppercase: boolean;
  lowercase: boolean;
  digits: boolean;
  symbols: boolean;
  excludeAmbiguous: boolean;
};

export const PASSWORD_SETS = {
  uppercase: "ABCDEFGHIJKLMNOPQRSTUVWXYZ",
  lowercase: "abcdefghijklmnopqrstuvwxyz",
  digits: "0123456789",
  symbols: "!@#$%^&*()-_=+[]{};:,.?/",
};

const AMBIGUOUS = new Set("O0oIl1|`'\"");

function secureIndex(max: number): number {
  if (max <= 0) return 0;
  const limit = Math.floor(0x1_0000_0000 / max) * max;
  const buffer = new Uint32Array(1);
  do {
    crypto.getRandomValues(buffer);
  } while (buffer[0] >= limit);
  return buffer[0] % max;
}

function poolFor(options: PasswordOptions): string {
  let pool = "";
  if (options.uppercase) pool += PASSWORD_SETS.uppercase;
  if (options.lowercase) pool += PASSWORD_SETS.lowercase;
  if (options.digits) pool += PASSWORD_SETS.digits;
  if (options.symbols) pool += PASSWORD_SETS.symbols;
  if (options.excludeAmbiguous) pool = [...pool].filter((char) => !AMBIGUOUS.has(char)).join("");
  return pool;
}

export function passwordPool(options: PasswordOptions): string {
  return poolFor(options);
}

export function generatePassword(options: PasswordOptions): string | null {
  const classes = [
    options.uppercase ? PASSWORD_SETS.uppercase : "",
    options.lowercase ? PASSWORD_SETS.lowercase : "",
    options.digits ? PASSWORD_SETS.digits : "",
    options.symbols ? PASSWORD_SETS.symbols : "",
  ]
    .map((set) => (options.excludeAmbiguous ? [...set].filter((char) => !AMBIGUOUS.has(char)).join("") : set))
    .filter(Boolean);
  const pool = poolFor(options);
  if (!classes.length || !pool) return null;

  const length = Math.max(classes.length, Math.min(64, Math.max(8, options.length)));
  const chars = classes.map((set) => set[secureIndex(set.length)]);
  while (chars.length < length) chars.push(pool[secureIndex(pool.length)]);
  for (let index = chars.length - 1; index > 0; index -= 1) {
    const swap = secureIndex(index + 1);
    [chars[index], chars[swap]] = [chars[swap], chars[index]];
  }
  return chars.join("");
}

export function passwordEntropy(length: number, poolSize: number): number {
  return poolSize > 1 ? Math.round(length * Math.log2(poolSize)) : 0;
}

export type Strength = "weak" | "medium" | "strong";

export function strengthFor(entropy: number): Strength {
  if (entropy < 50) return "weak";
  if (entropy < 80) return "medium";
  return "strong";
}
