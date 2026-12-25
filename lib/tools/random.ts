/** 基于 Web Crypto 的安全随机工具（拒绝采样消除模偏差）。 */

export function secureRandomInt(maxExclusive: number): number {
  if (maxExclusive <= 1) return 0;
  const limit = Math.floor(0x100000000 / maxExclusive) * maxExclusive;
  const buf = new Uint32Array(1);
  while (true) {
    crypto.getRandomValues(buf);
    if (buf[0] < limit) return buf[0] % maxExclusive;
  }
}

export const PASSWORD_SETS = {
  lower: "abcdefghijklmnopqrstuvwxyz",
  upper: "ABCDEFGHIJKLMNOPQRSTUVWXYZ",
  digits: "0123456789",
  symbols: "!@#$%^&*()-_=+[]{};:,.?~",
} as const;

export function generatePassword(
  length: number,
  options: {
    lower: boolean;
    upper: boolean;
    digits: boolean;
    symbols: boolean;
    excludeAmbiguous?: boolean;
  },
): string {
  let pool = "";
  const required: string[] = [];
  const ambiguous = /[Il1O0|`'"]/g;
  const clean = (s: string) => (options.excludeAmbiguous ? s.replace(ambiguous, "") : s);
  if (options.lower) {
    const set = clean(PASSWORD_SETS.lower);
    pool += set;
    required.push(set[secureRandomInt(set.length)]);
  }
  if (options.upper) {
    const set = clean(PASSWORD_SETS.upper);
    pool += set;
    required.push(set[secureRandomInt(set.length)]);
  }
  if (options.digits) {
    const set = clean(PASSWORD_SETS.digits);
    pool += set;
    required.push(set[secureRandomInt(set.length)]);
  }
  if (options.symbols) {
    const set = clean(PASSWORD_SETS.symbols);
    pool += set;
    required.push(set[secureRandomInt(set.length)]);
  }
  if (!pool) throw new Error("请至少勾选一种字符类型。");
  const safeLen = Math.max(required.length, Math.min(128, Math.max(4, length)));
  const chars = [...required];
  while (chars.length < safeLen) chars.push(pool[secureRandomInt(pool.length)]);
  return shuffleStrings(chars).join("");
}

export function shuffleStrings<T>(input: readonly T[]): T[] {
  const arr = [...input];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = secureRandomInt(i + 1);
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function generateUuids(count: number, hyphen = true, upper = false): string[] {
  const out: string[] = [];
  for (let i = 0; i < Math.min(500, Math.max(1, count)); i++) {
    let id = crypto.randomUUID();
    if (!hyphen) id = id.replace(/-/g, "");
    if (upper) id = id.toUpperCase();
    out.push(id);
  }
  return out;
}

export function convertRadix(raw: string, fromBase: number, toBase: number): string {
  let cleaned = raw.trim().toLowerCase();
  const negative = cleaned.startsWith("-");
  if (negative) cleaned = cleaned.slice(1);
  if (
    (fromBase === 16 && cleaned.startsWith("0x")) ||
    (fromBase === 2 && cleaned.startsWith("0b")) ||
    (fromBase === 8 && cleaned.startsWith("0o"))
  ) {
    cleaned = cleaned.slice(2);
  }
  const digits = cleaned;
  if (!digits) throw new Error("请输入待转换的数字。");
  const alphabet = "0123456789abcdefghijklmnopqrstuvwxyz";
  let value = BigInt(0);
  const base = BigInt(fromBase);
  for (const ch of digits) {
    const idx = alphabet.indexOf(ch);
    if (idx === -1 || idx >= fromBase) {
      throw new Error(`字符「${ch}」不属于 ${fromBase} 进制数字范围。`);
    }
    value = value * base + BigInt(idx);
  }
  const target = BigInt(toBase);
  if (value === BigInt(0)) return "0";
  let result = "";
  let rest = value;
  while (rest > 0n) {
    result = alphabet[Number(rest % target)] + result;
    rest = rest / target;
  }
  return (negative ? "-" : "") + result;
}
