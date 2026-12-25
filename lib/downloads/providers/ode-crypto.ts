/**
 * ODE EData 加密：英文字母凯撒 +3（A-Z / a-z 循环位移），其余字符保持不变。
 */
export function odeEncryptData(plain: string): string {
  let out = "";
  for (let i = 0; i < plain.length; i++) {
    const code = plain.charCodeAt(i);
    if (code >= 65 && code <= 90) {
      out += String.fromCharCode(((code - 65 + 3) % 26) + 65);
    } else if (code >= 97 && code <= 122) {
      out += String.fromCharCode(((code - 97 + 3) % 26) + 97);
    } else {
      out += plain[i];
    }
  }
  return out;
}

/**
 * ODE s.c(text, "3")：Base64 解码后逐字节减去字符 "3" 的 ASCII 51。
 */
export function odeDecodeOffset51(text: string): string {
  const buffer = Buffer.from(text.trim(), "base64");
  let out = "";
  for (const byte of buffer) {
    out += String.fromCharCode(byte - 51);
  }
  return out;
}

/**
 * /wodown/resources/ 响应解析：先直接 JSON.parse(text)，失败再兜底减 51 后解析。
 * 正常 JSON 绝不套减 51，避免解出乱码。
 */
export function odeParseResponseText(text: string): Record<string, unknown> {
  try {
    const parsed: unknown = JSON.parse(text);
    if (parsed && typeof parsed === "object") return parsed as Record<string, unknown>;
  } catch {
    // fall through to base64-51 fallback
  }
  const decoded = odeDecodeOffset51(text);
  const parsed: unknown = JSON.parse(decoded);
  if (!parsed || typeof parsed !== "object") {
    throw new Error("ODE 响应不是有效 JSON 对象");
  }
  return parsed as Record<string, unknown>;
}
