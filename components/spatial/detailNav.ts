"use client";

/**
 * 详情页同分类上/下一条同步步进器：
 * 维护模块级 pending 序号，键盘连按 / 鼠标连点 / 加载兜底胶囊共用同一状态，
 * 不依赖上一跳路由是否已提交渲染。
 */
type DetailNavState = {
  ids: string[];
  pending: number;
  pendingAt: number;
  lastIndex: number;
  routerPush: ((href: string) => void) | null;
  installed: boolean;
};

const state: DetailNavState = {
  ids: [],
  pending: -1,
  pendingAt: 0,
  lastIndex: 0,
  routerPush: null,
  installed: false,
};

function isDetailPath(): boolean {
  return /^\/resources\/[0-9a-f-]{36}$/i.test(window.location.pathname);
}

export function detailNavStep(delta: number): boolean {
  const len = state.ids.length;
  if (len < 2 || !state.routerPush || typeof window === "undefined" || !isDetailPath()) {
    return false;
  }
  const base = state.pending >= 0 ? state.pending : state.lastIndex;
  const next = (base + delta + len) % len;
  state.pending = next;
  state.pendingAt = performance.now();
  state.routerPush(`/resources/${state.ids[next]}`);
  return true;
}

export function detailNavHref(delta: number): string | null {
  const len = state.ids.length;
  if (len < 2) return null;
  const base = state.pending >= 0 ? state.pending : state.lastIndex;
  return `/resources/${state.ids[(base + delta + len) % len]}`;
}

export function detailNavRegister(
  ids: string[],
  index: number,
  routerPush: (href: string) => void,
): void {
  state.ids = ids;
  state.routerPush = routerPush;
  const now = performance.now();
  if (state.pending < 0 || now - state.pendingAt > 800 || state.pending === index) {
    state.pending = index;
  }
  state.lastIndex = index;
  installKeyNav();
  (window as unknown as { __detailNavInfo?: () => unknown }).__detailNavInfo = () => ({
    ids: state.ids.slice(),
    length: state.ids.length,
    index: state.lastIndex,
    pending: state.pending,
    currentId: window.location.pathname.split("/").pop(),
  });
}

function installKeyNav(): void {
  if (state.installed || typeof window === "undefined") return;
  state.installed = true;
  const onKey = (event: KeyboardEvent) => {
    const tag = (event.target as HTMLElement | null)?.tagName;
    if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
    if (!isDetailPath()) return;
    if (detailNavStep(event.key === "ArrowRight" ? 1 : -1)) event.preventDefault();
  };
  window.addEventListener("keydown", onKey);
}
