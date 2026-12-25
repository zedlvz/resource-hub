export interface JwtPayloadResult {
  header: Record<string, unknown> | null;
  payload: Record<string, unknown> | null;
  signatureLength: number;
  error: string;
  times: { claim: string; label: string; iso: string; expired?: boolean }[];
}

function decodeBase64Url(segment: string): string {
  const normalized = segment.replace(/-/g, "+").replace(/_/g, "/");
  const padded = normalized + "=".repeat((4 - (normalized.length % 4)) % 4);
  const binary = atob(padded);
  const bytes = Uint8Array.from(binary, (ch) => ch.charCodeAt(0));
  return new TextDecoder("utf-8", { fatal: false }).decode(bytes);
}

export function decodeJwt(token: string): JwtPayloadResult {
  const trimmed = token.trim().replace(/^Bearer\s+/i, "");
  const empty: JwtPayloadResult = {
    header: null,
    payload: null,
    signatureLength: 0,
    error: "",
    times: [],
  };
  if (!trimmed) return empty;
  const parts = trimmed.split(".");
  if (parts.length < 2)
    return { ...empty, error: "JWT 格式不正确：应由 Header.Payload.Signature 三段组成。" };
  try {
    const header = JSON.parse(decodeBase64Url(parts[0])) as Record<string, unknown>;
    const payload = JSON.parse(decodeBase64Url(parts[1])) as Record<string, unknown>;
    const times: JwtPayloadResult["times"] = [];
    const nowSec = Math.floor(Date.now() / 1000);
    const labels: Record<string, string> = {
      iat: "签发时间",
      exp: "过期时间",
      nbf: "生效时间",
      auth_time: "认证时间",
    };
    for (const [claim, label] of Object.entries(labels)) {
      const raw = payload[claim];
      if (typeof raw === "number" && Number.isFinite(raw)) {
        times.push({
          claim,
          label,
          iso: new Date(raw * 1000).toLocaleString(),
          expired: claim === "exp" ? raw < nowSec : undefined,
        });
      }
    }
    return {
      header,
      payload,
      signatureLength: parts[2] ? parts[2].length : 0,
      error: "",
      times,
    };
  } catch {
    return {
      ...empty,
      error: "无法解码 JWT：请确认是有效的 Base64URL 编码且 Header/Payload 为 JSON。",
    };
  }
}
