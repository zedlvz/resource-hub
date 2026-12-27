export const DEFAULT_NEXT_PATH = "/me";

const UNSAFE_CHARS = /[\u0000-\u001f\u007f\\]/;
const SAFE_ORIGIN = "https://resource-hub.local";

/**
 * 严格白名单校验站内回跳目标：
 * 仅允许单个 "/" 开头的相对路径，拒绝 "//"、"//evil.com"、"/\\"、反斜杠、控制字符与绝对外域 URL；
 * 经 new URL 同源归一化后仅返回 pathname + search + hash（保留 hash 锚点）。
 */
export function getSafeNextPath(
  raw: string | null | undefined,
  fallback = DEFAULT_NEXT_PATH,
): string {
  if (typeof raw !== "string" || !raw.startsWith("/") || raw.startsWith("//")) return fallback;
  if (UNSAFE_CHARS.test(raw)) return fallback;

  try {
    const url = new URL(raw, SAFE_ORIGIN);
    if (url.origin !== SAFE_ORIGIN) return fallback;
    if (!url.pathname.startsWith("/") || url.pathname.startsWith("//")) return fallback;
    return `${url.pathname}${url.search}${url.hash}`;
  } catch {
    return fallback;
  }
}

/** 从 searchParams.next 解析安全目标与可透传的 ?next= 片段（无 next 时 nextQuery 为空串）。 */
export function resolveNextFromSearchParams(sp: { next?: string | string[] }): {
  nextPath: string;
  nextQuery: string;
} {
  const raw = Array.isArray(sp.next) ? sp.next[0] : sp.next;
  const nextPath = getSafeNextPath(raw);
  const hasRaw = typeof raw === "string" && raw.length > 0;
  return { nextPath, nextQuery: hasRaw ? `?next=${encodeURIComponent(nextPath)}` : "" };
}

/** 生成指向 /login 且带安全 next 的链接。 */
export function loginHrefWithNext(target: string): string {
  const safe = getSafeNextPath(target);
  return `/login?next=${encodeURIComponent(safe)}`;
}

/** 将服务端 searchParams 序列化为 "?..." 查询串（无参数时为空串）。 */
export function searchParamsToQuery(sp: Record<string, string | string[] | undefined>): string {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(sp)) {
    if (typeof value === "string") params.append(key, value);
    else if (Array.isArray(value)) {
      for (const item of value) params.append(key, item);
    }
  }
  const qs = params.toString();
  return qs ? `?${qs}` : "";
}
