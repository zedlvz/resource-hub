import { createHmac } from "crypto";

const MIN_HMAC_SECRET_LENGTH = 32;

export class PairCodeHmacConfigError extends Error {
  constructor() {
    super("PAIR_CODE_HMAC_SECRET 未配置或少于 32 个字符");
    this.name = "PairCodeHmacConfigError";
  }
}

function getHmacSecret(): string {
  const secret = process.env.PAIR_CODE_HMAC_SECRET?.trim() ?? "";
  if (secret.length < MIN_HMAC_SECRET_LENGTH) {
    throw new PairCodeHmacConfigError();
  }
  return secret;
}

export function isPairCodeHmacConfigured(): boolean {
  try {
    getHmacSecret();
    return true;
  } catch (error) {
    if (error instanceof PairCodeHmacConfigError) return false;
    throw error;
  }
}

/** 配对码仅存带服务端密钥的 HMAC-SHA256 hex；密钥缺失时抛错，绝不回退明文存储。 */
export function hashPairCode(code: string): string {
  return createHmac("sha256", getHmacSecret()).update(code, "utf8").digest("hex");
}
