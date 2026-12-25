/** 本地浏览历史：纯客户端 localStorage 存储，不上传服务器。 */
export interface ViewHistoryItem {
  id: string;
  name: string;
  tagline: string;
  iconUrl: string | null;
  categoryName: string;
  viewedAt: number;
}

export const VIEW_HISTORY_KEY = "view-history-v1";
const MAX_ITEMS = 50;

export function readViewHistory(): ViewHistoryItem[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(VIEW_HISTORY_KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (v): v is ViewHistoryItem =>
        Boolean(v) &&
        typeof v.id === "string" &&
        typeof v.name === "string" &&
        typeof v.viewedAt === "number",
    );
  } catch {
    return [];
  }
}

function writeViewHistory(items: ViewHistoryItem[]): ViewHistoryItem[] {
  try {
    window.localStorage.setItem(VIEW_HISTORY_KEY, JSON.stringify(items));
  } catch {
    // 隐私模式写入失败时仅返回当前内存态
  }
  window.dispatchEvent(new Event("view-history-change"));
  return items;
}

export function recordView(item: Omit<ViewHistoryItem, "viewedAt">): ViewHistoryItem[] {
  const next = [
    { ...item, viewedAt: Date.now() },
    ...readViewHistory().filter((entry) => entry.id !== item.id),
  ].slice(0, MAX_ITEMS);
  return writeViewHistory(next);
}

export function removeView(id: string): ViewHistoryItem[] {
  return writeViewHistory(readViewHistory().filter((entry) => entry.id !== id));
}

export function clearViewHistory(): ViewHistoryItem[] {
  return writeViewHistory([]);
}
