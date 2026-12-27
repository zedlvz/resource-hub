"use client";

import { useEffect } from "react";

export const LIST_RETURN_KEY = "resource-hub:list-return:v1";
export const LIST_RESTORE_KEY = "resource-hub:restore-scroll:v1";
export const LIST_RETURN_TTL_MS = 30 * 60 * 1000;

export type ListReturnRecord = {
  url: string;
  scrollY: number;
  ts: number;
};

export function isValidListReturnUrl(url: unknown): url is string {
  if (typeof url !== "string" || url.length === 0 || url.length > 2048) return false;
  if (/[\x00-\x1f\x7f\\]/.test(url)) return false;
  return /^\/resources(\?.*)?$/.test(url) && !url.startsWith("//");
}

export function readListReturnRecord(): ListReturnRecord | null {
  try {
    const raw = window.sessionStorage.getItem(LIST_RETURN_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<ListReturnRecord>;
    if (
      !isValidListReturnUrl(parsed.url) ||
      typeof parsed.ts !== "number" ||
      Date.now() - parsed.ts > LIST_RETURN_TTL_MS ||
      typeof parsed.scrollY !== "number" ||
      !Number.isFinite(parsed.scrollY)
    ) {
      return null;
    }
    return { url: parsed.url, scrollY: Math.max(0, parsed.scrollY), ts: parsed.ts };
  } catch {
    return null;
  }
}

/**
 * 列表记忆：仅响应普通左键点击同源资源详情链接（忽略修饰键、中键、新窗口、外链），
 * 记录当前 /resources 完整 query 与点击时 scrollY（30 分钟有效）。不劫持 popstate。
 */
export function ListReturnMemory() {
  useEffect(() => {
    const save = (scrollY: number) => {
      try {
        const current = window.location.pathname + window.location.search;
        if (!isValidListReturnUrl(current)) return;
        const record: ListReturnRecord = { url: current, scrollY, ts: Date.now() };
        window.sessionStorage.setItem(LIST_RETURN_KEY, JSON.stringify(record));
      } catch {
        // sessionStorage 不可用时静默降级为普通返回 /resources
      }
    };

    const onClick = (event: MouseEvent) => {
      if (
        event.defaultPrevented ||
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      ) {
        return;
      }
      const anchor = (event.target as HTMLElement | null)?.closest("a");
      if (!anchor) return;
      if (anchor.target && anchor.target !== "_self") return;
      if (anchor.hasAttribute("download")) return;
      const raw = anchor.getAttribute("href");
      if (!raw) return;
      let url: URL;
      try {
        url = new URL(anchor.href, window.location.href);
      } catch {
        return;
      }
      if (url.origin !== window.location.origin) return;
      // 只匹配资源详情路径，不匹配列表分页/筛选链接
      if (!/^\/resources\/[^/?#]+$/.test(url.pathname)) return;
      save(window.scrollY);
    };

    // 捕获阶段记录：Next <Link> 会在 React 冒泡阶段 preventDefault()，冒泡到 document 时 defaultPrevented 已为 true
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, []);

  return null;
}
