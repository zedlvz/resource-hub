import type { MouseEvent } from "react";

export type FilterValues = {
  keyword: string;
  category: string;
  type: string;
  platform: string;
  license: string;
  sort: string;
};

/** 列表 URL 参数构造：除显式传入 page 外一律省略 page（筛选/排序/移除筛选时回到第 1 页）。 */
export function buildListHref(values: FilterValues, page?: number): string {
  const params = new URLSearchParams();
  if (values.keyword.trim()) params.set("keyword", values.keyword.trim());
  if (values.category) params.set("category", values.category);
  if (values.type) params.set("type", values.type);
  if (values.platform) params.set("platform", values.platform);
  if (values.license) params.set("license", values.license);
  if (values.sort && values.sort !== "latest") params.set("sort", values.sort);
  if (page && page > 1) params.set("page", String(page));
  return params.size ? `/resources?${params.toString()}` : "/resources";
}

export const LIST_FOCUS_RESTORE_KEY = "resource-hub:list-focus:v1";

export function saveListFocusRestore(id: string) {
  try {
    window.sessionStorage.setItem(LIST_FOCUS_RESTORE_KEY, id);
  } catch {
    // 忽略隐私模式下的存储异常
  }
}

export function isPlainLeftClick(event: MouseEvent<HTMLAnchorElement>): boolean {
  return (
    !event.defaultPrevented &&
    event.button === 0 &&
    !event.metaKey &&
    !event.ctrlKey &&
    !event.shiftKey &&
    !event.altKey &&
    (!event.currentTarget.target || event.currentTarget.target === "_self") &&
    !event.currentTarget.hasAttribute("download")
  );
}
