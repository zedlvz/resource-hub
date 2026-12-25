import { odeEncryptData, odeParseResponseText } from "@/lib/downloads/providers/ode-crypto";

const DEFAULT_BASE = "https://www.uy5.net/";
const DEFAULT_FALLBACK = "http://103.39.221.38:8885/";
const TIMEOUT_MS = 10_000;

export const ODE_USER_AGENT =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) ODE/1.6.9 Chrome/120.0.0.0 Electron/28.0.0 Safari/537.36";

export class OdeApiError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "OdeApiError";
  }
}

function normalizeBase(raw: string): string {
  const trimmed = raw.trim();
  return trimmed.endsWith("/") ? trimmed : `${trimmed}/`;
}

export function getOdeBases(): string[] {
  const primary = normalizeBase(process.env.ODE_API_BASE || DEFAULT_BASE);
  const fallback = normalizeBase(process.env.ODE_API_FALLBACK || DEFAULT_FALLBACK);
  return primary === fallback ? [primary] : [primary, fallback];
}

async function postOnce(base: string, plainQuery: string): Promise<Record<string, unknown>> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const response = await fetch(new URL("wodown/resources/", base), {
      method: "POST",
      headers: {
        "User-Agent": ODE_USER_AGENT,
        Origin: "https://www.uy5.net",
        Referer: "https://www.uy5.net/",
        "Content-Type": "application/json;charset=UTF-8",
      },
      body: JSON.stringify({ EData: odeEncryptData(plainQuery) }),
      signal: controller.signal,
      cache: "no-store",
    });

    if (response.status >= 500 || response.status === 408 || response.status === 429) {
      throw new OdeApiError(`ODE 服务暂不可用（HTTP ${response.status}）`);
    }
    const text = await response.text();
    if (!response.ok) {
      throw new OdeApiError(`ODE 接口返回 HTTP ${response.status}`);
    }
    let body: Record<string, unknown>;
    try {
      body = odeParseResponseText(text);
    } catch {
      throw new OdeApiError("ODE 响应解析失败");
    }
    return body;
  } catch (error) {
    if (error instanceof OdeApiError) throw error;
    const reason = error instanceof Error && error.name === "AbortError" ? "请求超时" : "网络异常";
    throw new OdeApiError(`ODE 接口${reason}`);
  } finally {
    clearTimeout(timer);
  }
}

/** 主域名超时/网络异常/5xx 时自动切备用地址重试 1 次。 */
export async function odeRequest(plainQuery: string): Promise<Record<string, unknown>> {
  const bases = getOdeBases();
  let lastError: OdeApiError | null = null;
  for (const base of bases) {
    try {
      return await postOnce(base, plainQuery);
    } catch (error) {
      lastError = error instanceof OdeApiError ? error : new OdeApiError("ODE 接口异常");
    }
  }
  throw lastError ?? new OdeApiError("ODE 接口异常");
}

/** 兼容嵌套 data 解包与顶层返回两种结构。 */
export function unwrapOdeBody(body: Record<string, unknown>): Record<string, unknown> {
  const data = body.data;
  if (data && typeof data === "object" && !Array.isArray(data)) {
    const nested = data as Record<string, unknown>;
    return { ...body, ...nested };
  }
  return body;
}
