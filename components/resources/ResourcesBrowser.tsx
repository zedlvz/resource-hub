"use client";

import Link from "next/link";
import { createPortal } from "react-dom";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Box, ChevronLeft, ChevronRight, LayoutGrid, SlidersHorizontal, XIcon } from "lucide-react";
import {
  startTransition,
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import { useSpatial } from "@/components/spatial/SpatialProvider";

import { ListResultsSkeleton } from "@/components/resources/ListResultsSkeleton";
import { ListReturnMemory, LIST_RESTORE_KEY } from "@/components/resources/ListReturnMemory";
import { ResourceFilters } from "@/components/ResourceFilters";
import { Button } from "@/components/ui/button";
import { Tag } from "@/components/ui/tag";
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { displayCategoryName } from "@/lib/category-display";
import {
  buildListHref,
  isPlainLeftClick,
  LIST_FOCUS_RESTORE_KEY,
  type FilterValues,
} from "@/lib/list-url";
import { RESOURCE_TYPE_LABELS } from "@/lib/labels";
import { cn } from "@/lib/utils";

const SORTS = ["latest", "hot", "rating"] as const;
type ActiveFilterItem = { key: keyof FilterValues; label: string; display: string };

type Props = {
  licenses: string[];
  categories: { slug: string; name: string; _count?: { resources: number } }[];
  totalApproved?: number;
  children: React.ReactNode;
};

const listScrollPositions = new Map<string, number>();

function rememberScrollPosition(url: string, y: number) {
  if (listScrollPositions.size >= 80 && !listScrollPositions.has(url)) {
    const oldest = listScrollPositions.keys().next().value;
    if (oldest) listScrollPositions.delete(oldest);
  }
  listScrollPositions.set(url, y);
}

function restoreScrollOnce(targetUrl: string, targetY: number) {
  let cancelled = false;
  let attempts = 0;
  let timer: ReturnType<typeof setTimeout> | null = null;

  const cancelByUser = () => {
    cancelled = true;
    if (timer) clearTimeout(timer);
    window.removeEventListener("wheel", cancelByUser);
    window.removeEventListener("touchstart", cancelByUser);
  };

  const cleanup = () => {
    if (timer) clearTimeout(timer);
    window.removeEventListener("wheel", cancelByUser);
    window.removeEventListener("touchstart", cancelByUser);
  };

  const tick = () => {
    if (cancelled) return;
    attempts += 1;
    const current = window.location.pathname + window.location.search;
    if (current !== targetUrl) {
      cleanup();
      return;
    }
    const maxY = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
    const y = Math.min(Math.max(0, targetY), maxY);
    window.scrollTo({ top: y, behavior: "auto" });
    const diff = Math.abs(window.scrollY - targetY);
    if (diff <= 20 || attempts >= 30) {
      cleanup();
      return;
    }
    timer = setTimeout(tick, 50);
  };

  tick();
  requestAnimationFrame(tick);
  window.addEventListener("wheel", cancelByUser, { passive: true });
  window.addEventListener("touchstart", cancelByUser, { passive: true });
  return () => {
    cancelled = true;
    cleanup();
  };
}

/**
 * 列表常驻客户端外壳：桌面左侧分类菜单 + 380px 全高玻璃筛选抽屉 + 右下控制区，SPA 软导航不整页刷新。
 */
export function ResourcesBrowser({ licenses, categories, totalApproved, children }: Props) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const searchString = searchParams.toString();
  const currentUrl = pathname + (searchString ? `?${searchString}` : "");

  const [targetHref, setTargetHref] = useState<string | null>(null);
  const targetHrefRef = useRef<string | null>(null);
  const isPending = targetHref !== null;
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [panelOpen, setPanelOpen] = useState(false);
  const filterTriggerRef = useRef<HTMLButtonElement | null>(null);
  const [ringProgressText, setRingProgressText] = useState<string>("");
  const restoreCleanupRef = useRef<(() => void) | null>(null);
  const popstateRef = useRef<{ url: string; y: number | null } | null>(null);
  const wasPendingRef = useRef(false);

  const values: FilterValues = {
    keyword: searchParams.get("keyword") ?? "",
    category: searchParams.get("category") ?? "",
    type: searchParams.get("type") ?? "",
    platform: searchParams.get("platform") ?? "",
    license: searchParams.get("license") ?? "",
    sort: (SORTS as readonly string[]).includes(searchParams.get("sort") ?? "")
      ? (searchParams.get("sort") as string)
      : "latest",
  };

  const activeFilters: ActiveFilterItem[] = [];
  if (values.keyword)
    activeFilters.push({ key: "keyword", label: "关键词", display: values.keyword });
  if (values.category) {
    const cat = categories.find((item) => item.slug === values.category);
    const name = cat ? displayCategoryName(cat.slug, cat.name) : undefined;
    activeFilters.push({ key: "category", label: "分类", display: name ?? values.category });
  }
  if (values.type) {
    activeFilters.push({
      key: "type",
      label: "类型",
      display: RESOURCE_TYPE_LABELS[values.type] ?? values.type,
    });
  }
  if (values.platform) {
    activeFilters.push({ key: "platform", label: "平台", display: values.platform });
  }
  if (values.license) {
    activeFilters.push({ key: "license", label: "授权", display: values.license });
  }
  const activeCount = activeFilters.length;

  const sortedCategories = useMemo(
    () =>
      categories
        .filter((c) => (c._count ? c._count.resources > 0 : true))
        .slice()
        .sort((a, b) => (b._count?.resources ?? 0) - (a._count?.resources ?? 0)),
    [categories],
  );

  const { step, view2d, setView2d, setDrawerOpen: setSpatialDrawerOpen } = useSpatial();

  // 抽屉开关同步给 WebGL 引擎（卡环右移避让抽屉），抽屉打开期间隐藏左侧分类 nav 与左下标签避免叠加
  useEffect(() => {
    setSpatialDrawerOpen(panelOpen);
    return () => setSpatialDrawerOpen(false);
  }, [panelOpen, setSpatialDrawerOpen]);

  // 右下极简进度（03 / 361）：轮询引擎只读探针，仅文本变化时更新 state
  useEffect(() => {
    if (view2d) {
      setRingProgressText("");
      return;
    }
    const update = () => {
      const info = (
        window as unknown as {
          __spatialInfo?: () => { ringIndex?: number; ringTotal?: number } | undefined;
        }
      ).__spatialInfo?.();
      if (!info || typeof info.ringTotal !== "number") return;
      const total = info.ringTotal ?? 0;
      const idx = (info.ringIndex ?? 0) + 1;
      const text = total > 0 ? `${String(idx).padStart(2, "0")} / ${total}` : "00 / 0";
      setRingProgressText((prev) => (prev === text ? prev : text));
    };
    update();
    const t = window.setInterval(update, 140);
    return () => window.clearInterval(t);
  }, [view2d]);

  const closeDesktopPanel = useCallback(() => {
    setPanelOpen(false);
    requestAnimationFrame(() => {
      filterTriggerRef.current?.focus({ preventScroll: true });
    });
  }, []);

  useEffect(() => {
    if (!panelOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        closeDesktopPanel();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [panelOpen, closeDesktopPanel]);

  const consumeFocusTarget = useCallback(() => {
    let focusId: string | null = null;
    try {
      focusId = window.sessionStorage.getItem(LIST_FOCUS_RESTORE_KEY);
      if (focusId) window.sessionStorage.removeItem(LIST_FOCUS_RESTORE_KEY);
    } catch {
      return;
    }
    if (!focusId) return;
    const targetId = focusId;
    requestAnimationFrame(() => {
      document.getElementById(targetId)?.focus({ preventScroll: true });
    });
  }, []);

  const clearPending = useCallback(() => {
    targetHrefRef.current = null;
    setTargetHref(null);
  }, []);

  const navigate = useCallback(
    (href: string) => {
      setDrawerOpen(false);
      const browserUrl = window.location.pathname + window.location.search;
      if (href === browserUrl || href === currentUrl) {
        clearPending();
        consumeFocusTarget();
        return;
      }
      targetHrefRef.current = href;
      setTargetHref(href);
      startTransition(() => {
        router.push(href, { scroll: false });
      });
    },
    [clearPending, consumeFocusTarget, currentUrl, router],
  );

  useEffect(() => {
    if (targetHrefRef.current === currentUrl) clearPending();
  }, [clearPending, currentUrl]);

  useEffect(() => {
    if (!isPending) return;
    const check = () => {
      if (window.location.pathname + window.location.search === targetHrefRef.current) {
        clearPending();
      }
    };
    const poll = window.setInterval(check, 100);
    const safety = window.setTimeout(clearPending, 6000);
    return () => {
      window.clearInterval(poll);
      window.clearTimeout(safety);
    };
  }, [clearPending, isPending]);

  useEffect(() => {
    const finished = wasPendingRef.current && !isPending;
    wasPendingRef.current = isPending;
    if (finished) consumeFocusTarget();
  }, [consumeFocusTarget, isPending]);

  useEffect(() => {
    const onScroll = () => {
      rememberScrollPosition(window.location.pathname + window.location.search, window.scrollY);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    const onPopState = () => {
      clearPending();
      const url = window.location.pathname + window.location.search;
      popstateRef.current = { url, y: listScrollPositions.get(url) ?? null };
    };
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, [clearPending]);

  useEffect(() => {
    const browserUrl = window.location.pathname + window.location.search;
    let restored = false;
    try {
      const raw = window.sessionStorage.getItem(LIST_RESTORE_KEY);
      if (raw) {
        const flag = JSON.parse(raw) as { url?: string; scrollY?: number; ts?: number };
        if (
          flag.url === browserUrl &&
          typeof flag.scrollY === "number" &&
          typeof flag.ts === "number" &&
          Date.now() - flag.ts < 60_000
        ) {
          window.sessionStorage.removeItem(LIST_RESTORE_KEY);
          restored = true;
          restoreCleanupRef.current?.();
          restoreCleanupRef.current = restoreScrollOnce(flag.url, flag.scrollY);
        }
      }
    } catch {
      // 忽略损坏标记
    }

    if (!restored && popstateRef.current) {
      const target = popstateRef.current;
      if (target.url === browserUrl) {
        popstateRef.current = null;
        if (typeof target.y === "number") {
          restoreCleanupRef.current?.();
          restoreCleanupRef.current = restoreScrollOnce(browserUrl, target.y);
        }
      }
    }
  }, [currentUrl, pathname]);

  const onLinkClick = (event: React.MouseEvent<HTMLAnchorElement>, href: string) => {
    if (!isPlainLeftClick(event)) return;
    event.preventDefault();
    navigate(href);
  };

  const onPaginationClickCapture = (event: React.MouseEvent<HTMLDivElement>) => {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)
      return;
    const targetNode = event.target as HTMLElement | null;
    if (!targetNode?.closest("[data-list-pagination]")) return;
    const anchor = targetNode.closest("a");
    if (!anchor || (anchor.target && anchor.target !== "_self")) return;
    if (!anchor.getAttribute("href")) return;
    event.preventDefault();
    event.stopPropagation();
    const target = new URL(anchor.href, window.location.href);
    navigate(target.pathname + target.search);
  };

  const catLinkMotion =
    "origin-left transition-transform duration-200 hover:translate-x-1.5 hover:scale-[1.04] active:scale-[0.97]";

  return (
    <div className="relative min-h-[100svh] w-full">
      <ListReturnMemory />

      {isPending ? (
        <div
          aria-hidden="true"
          data-list-progress=""
          className="pointer-events-none fixed inset-x-0 top-0 z-[115] h-[2px] overflow-hidden bg-white/10"
        >
          <div className="list-progress-bar h-full w-[40%] bg-white" />
        </div>
      ) : null}
      <span className="sr-only" role="status" aria-live="polite">
        {isPending ? "正在更新筛选结果" : ""}
      </span>

      {/* 左侧分类菜单：隐藏 0 条分类、按数量降序、右侧浅灰等宽数量、激活项 2px 细亮线；抽屉打开期间不渲染 */}
      {!panelOpen ? (
        <nav
          aria-label="资源分类筛选"
          data-spatial-hud-interactive=""
          data-category-nav=""
          className="pointer-events-auto fixed left-5 top-[22%] z-[120] hidden w-[188px] md:block lg:left-16"
        >
          <ul className="space-y-1 text-[12px] tracking-wide">
            <li>
              <Link
                href="/resources"
                prefetch={false}
                onClick={(e) => onLinkClick(e, "/resources")}
                className={cn(
                  "relative flex w-full items-center gap-2.5 rounded-md px-3 py-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/50",
                  catLinkMotion,
                  !values.category
                    ? "bg-white/[0.07] text-white"
                    : "text-white/65 hover:text-white",
                )}
              >
                <span
                  className={cn(
                    "absolute bottom-2 left-0 top-2 w-[2px] rounded-full",
                    !values.category ? "bg-cyan-100" : "bg-transparent",
                  )}
                />
                <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-current opacity-55" />
                <span className="truncate">全部资源</span>
                {typeof totalApproved === "number" ? (
                  <span className="ml-auto font-mono text-[10px] tabular-nums text-white/40">
                    {totalApproved}
                  </span>
                ) : null}
              </Link>
            </li>
            {sortedCategories.map((category) => {
              const href = buildListHref({ ...values, category: category.slug });
              const active = values.category === category.slug;
              const label = displayCategoryName(category.slug, category.name);
              return (
                <li key={category.slug}>
                  <Link
                    href={href}
                    prefetch={false}
                    data-category-slug={category.slug}
                    onClick={(e) => onLinkClick(e, href)}
                    className={cn(
                      "relative flex w-full items-center gap-2.5 rounded-md px-3 py-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/50",
                      catLinkMotion,
                      active ? "bg-white/[0.07] text-white" : "text-white/65 hover:text-white",
                    )}
                  >
                    <span
                      className={cn(
                        "absolute bottom-2 left-0 top-2 w-[2px] rounded-full",
                        active ? "bg-cyan-100" : "bg-transparent",
                      )}
                    />
                    <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-current opacity-55" />
                    <span className="truncate">{label}</span>
                    {category._count ? (
                      <span className="ml-auto font-mono text-[10px] tabular-nums text-white/40">
                        {category._count.resources}
                      </span>
                    ) : null}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
      ) : null}

      {/* 常驻「筛选 / 搜索」打开按钮：抽屉开关期间不卸载，Esc 关闭后焦点归还此按钮 */}
      <button
        ref={filterTriggerRef}
        id="desktop-filter-trigger"
        type="button"
        data-filter-open-btn=""
        data-spatial-hud-interactive=""
        aria-expanded={panelOpen}
        onClick={() => (panelOpen ? closeDesktopPanel() : setPanelOpen(true))}
        className={`micro-press micro-press-sm fixed left-5 top-[calc(22%+332px)] z-[120] hidden min-h-10 items-center gap-2 rounded-full border border-white/20 bg-white/[0.05] px-4 text-[12px] tracking-wide text-white/85 backdrop-blur-xl hover:border-white/45 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-200/70 md:inline-flex lg:left-16${panelOpen ? " invisible" : ""}`}
      >
        <SlidersHorizontal aria-hidden="true" className="size-3.5 text-white/60" />
        <span>筛选 / 搜索</span>
        {activeCount > 0 ? (
          <span className="font-mono text-[10px] text-cyan-100">{activeCount}</span>
        ) : null}
      </button>

      {/* 桌面左侧贴边全高玻璃筛选抽屉（Portal 到 body，脱离 MAIN z-10 层叠上下文，确保 z-130 高于顶栏 z-50） */}
      {panelOpen
        ? createPortal(
            <aside
              aria-label="筛选资源"
              data-filter-drawer=""
              data-spatial-hud-interactive=""
              className="filter-drawer-surface pointer-events-auto fixed bottom-0 left-0 top-0 z-[130] hidden w-[380px] max-w-[92vw] flex-col border-r border-white/12 text-white md:flex"
            >
              <div className="flex items-center justify-between border-b border-white/10 px-6 pb-5 pt-[76px]">
                <h2 className="m-0 text-[15px] font-medium tracking-wide text-white">筛选资源</h2>
                <button
                  type="button"
                  aria-label="关闭筛选"
                  onClick={closeDesktopPanel}
                  className="micro-press inline-flex size-9 items-center justify-center rounded-full border border-white/15 bg-white/[0.04] text-white/70 hover:border-white/35 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/50"
                >
                  <XIcon aria-hidden="true" className="size-4" />
                </button>
              </div>
              <div data-wheel-native="" className="flex-1 overflow-y-auto px-6 py-5">
                <ResourceFilters
                  idPrefix="desktop"
                  layout="drawer"
                  values={values}
                  licenses={licenses}
                  isPending={isPending}
                  onNavigate={navigate}
                />
              </div>
              <div className="filter-drawer-sticky sticky bottom-0 border-t border-white/10 px-6 py-4">
                <button
                  type="button"
                  data-drawer-collapse=""
                  onClick={closeDesktopPanel}
                  className="micro-press inline-flex h-11 w-full items-center justify-center rounded-full border border-white/15 bg-white/[0.06] text-[13px] text-white/85 hover:border-white/30 hover:bg-white/[0.11] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-200/50"
                >
                  收起筛选
                </button>
              </div>
            </aside>,
            document.body,
          )
        : null}

      {/* 左下激活筛选胶囊（抽屉打开时隐藏，杜绝与抽屉重叠） */}
      {!panelOpen && activeCount > 0 ? (
        <div
          data-spatial-hud-interactive=""
          className="pointer-events-auto fixed bottom-24 left-5 z-[120] hidden flex-wrap items-center gap-1.5 md:flex lg:left-16"
        >
          {activeFilters.map((item) => {
            const href = buildListHref({ ...values, [item.key]: "" });
            return (
              <Tag
                key={item.key}
                asChild
                interactive
                variant="primary"
                className="micro-press micro-press-sm h-8 rounded-full border border-white/20 bg-white/[0.06] px-3 text-[10px] font-mono text-white/80 backdrop-blur-xl hover:border-white/50 hover:text-white"
              >
                <Link
                  href={href}
                  prefetch={false}
                  aria-label={`移除筛选：${item.label} ${item.display}`}
                  onClick={(event) => onLinkClick(event, href)}
                >
                  <span className="max-w-[150px] truncate">
                    {item.label}：{item.display}
                  </span>
                  <XIcon aria-hidden="true" />
                </Link>
              </Tag>
            );
          })}
          <Button
            asChild
            variant="ghost"
            size="sm"
            className="micro-press-sm h-8 rounded-full border-white/15 bg-white/[0.04] px-3 font-mono text-[10px] text-white/70 hover:bg-white/10 hover:text-white"
          >
            <Link
              href="/resources"
              prefetch={false}
              onClick={(event) => onLinkClick(event, "/resources")}
            >
              清除全部
            </Link>
          </Button>
        </div>
      ) : null}

      {/* 手机端底部紧凑工具条 */}
      <div
        data-spatial-hud-interactive=""
        data-mobile-toolbar=""
        className="pointer-events-auto fixed inset-x-3 bottom-[20px] z-[120] flex items-center justify-between gap-1 md:hidden"
      >
        <Dialog open={drawerOpen} onOpenChange={setDrawerOpen}>
          <DialogTrigger asChild>
            <Button
              type="button"
              variant="outline"
              className="h-9 shrink-0 gap-1 rounded-full border-white/20 bg-white/[0.06] px-2.5 text-[11px] text-white/85 backdrop-blur-xl"
              aria-haspopup="dialog"
            >
              <SlidersHorizontal aria-hidden="true" className="size-3" />
              筛选 ({activeCount})
            </Button>
          </DialogTrigger>
          <DialogContent
            data-slot="mobile-filter-drawer"
            className="filter-drawer-surface bottom-0 left-0 right-0 top-auto max-h-[86dvh] w-full max-w-none translate-x-0 translate-y-0 gap-3 rounded-t-2xl rounded-b-none border-white/15 p-5 text-white shadow-none [animation-name:sheet-up] sm:max-w-none md:hidden"
          >
            <DialogTitle className="text-base text-white">筛选资源 ({activeCount})</DialogTitle>
            <div data-wheel-native="" className="overflow-y-auto">
              <ResourceFilters
                idPrefix="drawer"
                layout="drawer"
                values={values}
                licenses={licenses}
                isPending={isPending}
                onNavigate={navigate}
                onApplied={() => setDrawerOpen(false)}
              />
            </div>
          </DialogContent>
        </Dialog>
        <div aria-label="排序方式" className="flex items-center gap-2 text-[10px] tracking-wide">
          {SORTS.map((targetSort) => {
            const label = targetSort === "latest" ? "最新" : targetSort === "hot" ? "热门" : "高分";
            const active = values.sort === targetSort;
            const href = buildListHref({ ...values, sort: targetSort });
            return (
              <Link
                key={targetSort}
                href={href}
                prefetch={false}
                aria-current={active ? "page" : undefined}
                onClick={(event) => onLinkClick(event, href)}
                className={cn(
                  "micro-press micro-press-sm py-2",
                  active ? "text-white" : "text-white/45",
                )}
              >
                {label}
              </Link>
            );
          })}
        </div>
        <button
          type="button"
          onClick={() => setView2d(!view2d)}
          aria-pressed={view2d}
          className="micro-press micro-press-sm inline-flex h-9 items-center gap-1 rounded-full border border-white/20 bg-[#080b0e]/70 px-2.5 text-[10px] text-white/80 backdrop-blur-xl"
        >
          {view2d ? (
            <LayoutGrid aria-hidden="true" className="size-3" />
          ) : (
            <Box aria-hidden="true" className="size-3" />
          )}
          {view2d ? "2D" : "3D"}
        </button>
      </div>

      {/* 右下控制区（桌面端）：排序 / 3D-2D 切换 / 唯一一套 ‹ › 与极简进度 */}
      <div
        data-spatial-hud-interactive=""
        className="pointer-events-auto fixed bottom-6 right-5 z-[120] hidden flex-col items-end gap-3 md:flex sm:right-10"
      >
        <div aria-label="排序方式" className="flex items-center gap-2 text-[11px] tracking-wide">
          {SORTS.map((targetSort) => {
            const label = targetSort === "latest" ? "最新" : targetSort === "hot" ? "热门" : "高分";
            const active = values.sort === targetSort;
            const href = buildListHref({ ...values, sort: targetSort });
            return (
              <Link
                key={targetSort}
                href={href}
                prefetch={false}
                aria-current={active ? "page" : undefined}
                onClick={(event) => onLinkClick(event, href)}
                className={cn(
                  "micro-press micro-press-sm rounded-full px-2 py-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60",
                  active ? "text-white" : "text-white/45 hover:text-white",
                )}
              >
                {label}
              </Link>
            );
          })}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setView2d(!view2d)}
            aria-pressed={view2d}
            className="micro-press micro-press-sm inline-flex min-h-11 items-center gap-2 rounded-full border border-white/20 bg-[#080b0e]/70 px-4 text-[11px] text-white/80 backdrop-blur-xl hover:border-white/60 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
          >
            {view2d ? (
              <LayoutGrid aria-hidden="true" className="size-3.5" />
            ) : (
              <Box aria-hidden="true" className="size-3.5" />
            )}
            {view2d ? "2D 列表" : "3D 画廊"}
          </button>
          {!view2d ? (
            <div className="flex items-center gap-1.5">
              <span
                data-ring-progress=""
                className="mr-1 font-mono text-[11px] tabular-nums tracking-[0.12em] text-white/55"
              >
                {ringProgressText}
              </span>
              <button
                type="button"
                aria-label="上一张卡片"
                onClick={() => step(-1)}
                className="micro-press micro-press-lg inline-flex size-11 items-center justify-center rounded-full border border-white/20 bg-[#080b0e]/70 text-white/80 backdrop-blur-xl hover:border-white/60 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
              >
                <ChevronLeft aria-hidden="true" className="size-4" />
              </button>
              <button
                type="button"
                aria-label="下一张卡片"
                onClick={() => step(1)}
                className="micro-press micro-press-lg inline-flex size-11 items-center justify-center rounded-full border border-white/20 bg-[#080b0e]/70 text-white/80 backdrop-blur-xl hover:border-white/60 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
              >
                <ChevronRight aria-hidden="true" className="size-4" />
              </button>
            </div>
          ) : null}
        </div>
      </div>

      <div
        aria-busy={isPending}
        data-list-grid=""
        className={cn(isPending ? "opacity-[0.65] transition-none" : "opacity-100")}
        onClickCapture={onPaginationClickCapture}
      >
        <Suspense fallback={view2d ? <ListResultsSkeleton /> : null}>{children}</Suspense>
      </div>
    </div>
  );
}
