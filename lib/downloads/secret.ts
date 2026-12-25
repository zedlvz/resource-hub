import { createCipheriv, createDecipheriv, randomBytes } from "crypto";

const KEY_HEX_REGEX = /^[0-9a-fA-F]{64}$/;
const CIPHER_PREFIX = "v1";

function getKey(): Buffer {
  const raw = process.env.DOWNLOAD_SECRET_KEY?.trim() ?? "";
  if (!KEY_HEX_REGEX.test(raw)) {
    throw new Error("DOWNLOAD_SECRET_KEY 未配置或格式错误（需 32 字节 hex）");
  }
  return Buffer.from(raw, "hex");
}

/**
 * AES-256-GCM 加密解压密码。密文格式：v1.<iv base64url>.<tag base64url>.<data base64url>
 * 密钥仅从服务端环境变量 DOWNLOAD_SECRET_KEY 读取，绝不下发网页。
 */
export function encryptSecret(plain: string): string {
  const key = getKey();
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key, iv);
  const data = Buffer.concat([cipher.update(plain, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return [
    CIPHER_PREFIX,
    iv.toString("base64url"),
    tag.toString("base64url"),
    data.toString("base64url"),
  ].join(".");
}

export function decryptSecret(cipherText: string): string {
  const parts = cipherText.split(".");
  if (parts.length !== 4 || parts[0] !== CIPHER_PREFIX) {
    throw new Error("解压密码密文格式无效");
  }
  const key = getKey();
  const iv = Buffer.from(parts[1], "base64url");
  const tag = Buffer.from(parts[2], "base64url");
  const data = Buffer.from(parts[3], "base64url");
  if (iv.length !== 12 || tag.length !== 16) {
    throw new Error("解压密码密文参数无效");
  }
  const decipher = createDecipheriv("aes-256-gcm", key, iv);
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(data), decipher.final()]).toString("utf8");
}
