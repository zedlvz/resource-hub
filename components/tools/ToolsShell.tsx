"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { TOOL_COMPONENTS } from "@/components/tools/tool-component-map";
import {
  TOOL_COUNT,
  TOOL_GROUPS,
  TOOLS,
  getRelatedTools,
  getToolMeta,
  isToolId,
  type ToolId,
} from "@/lib/tools-registry";
import { cn } from "@/lib/utils";

const RECENT_KEY = "tools-recent-v1";
const FAVORITES_KEY = "tools-favorites-v1";

function readStoredIds(key: string): ToolId[] {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((v): v is ToolId => isToolId(String(v))).slice(0, 30);
  } catch {
    return [];
  }
}

export function ToolsShell({ initialTool }: { initialTool: ToolId }) {
  const [activeId, setActiveId] = useState<ToolId>(initialTool);
  const [query, setQuery] = useState("");
  const [recent, setRecent] = useState<ToolId[]>([]);
  const [favorites, setFavorites] = useState<ToolId[]>([]);
  const [mounted, setMounted] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [highlightIndex, setHighlightIndex] = useState(0);
  const filterRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setRecent(
      readStoredIds(RECENT_KEY)
        .filter((id) => id !== initialTool)
        .slice(0, 5),
    );
    setFavorites(readStoredIds(FAVORITES_KEY));
    setMounted(true);
  }, [initialTool]);

  const switchTool = useCallback((id: ToolId, focusPanel = false) => {
    setActiveId(id);
    if (typeof window !== "undefined") {
      const url = new URL(window.location.href);
      url.searchParams.set("tool", id);
      window.history.replaceState(null, "", url.toString());
      setRecent((prev) => {
        const next = [id, ...prev.filter((item) => item !== id)].slice(0, 5);
        try {
          localStorage.setItem(RECENT_KEY, JSON.stringify(next));
        } catch {
          // localStorage 不可用时仅保留内存态
        }
        return next;
      });
    }
    setHighlightIndex(0);
    if (focusPanel) {
      document.getElementById("tool-active-panel")?.scrollIntoView({ block: "nearest" });
    }
  }, []);

  // 初始挂载时把初始工具写入最近使用
  useEffect(() => {
    if (!mounted) return;
    setRecent((prev) => {
      const next = [activeId, ...prev.filter((id) => id !== activeId)].slice(0, 5);
      try {
        localStorage.setItem(RECENT_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mounted]);

  // Ctrl/Cmd + K 聚焦过滤框
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        filterRef.current?.focus();
        filterRef.current?.select();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const filteredGroups = useMemo(() => {
    const q = query.trim().toLowerCase();
    return TOOL_GROUPS.map((group) => ({
      ...group,
      tools: TOOLS.filter(
        (t) =>
          t.groupId === group.id &&
          (!q || `${t.name} ${t.description} ${t.keywords} ${t.id}`.toLowerCase().includes(q)),
      ),
    })).filter((g) => g.tools.length > 0);
  }, [query]);

  const flatFiltered = useMemo(() => filteredGroups.flatMap((g) => g.tools), [filteredGroups]);

  const activeMeta = getToolMeta(activeId);
  const activeGroupLabel = TOOL_GROUPS.find((g) => g.id === activeMeta.groupId)?.label ?? "";
  const ActiveComponent = TOOL_COMPONENTS[activeId];
  const related = useMemo(() => getRelatedTools(activeId, 3), [activeId]);
  const isFavorite = favorites.includes(activeId);

  function toggleFavorite() {
    setFavorites((prev) => {
      const next = prev.includes(activeId)
        ? prev.filter((id) => id !== activeId)
        : [activeId, ...prev];
      try {
        localStorage.setItem(FAVORITES_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  }

  async function copyCurrentLink() {
    const url = new URL(window.location.href);
    url.searchParams.set("tool", activeId);
    await navigator.clipboard.writeText(url.toString());
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 1500);
  }

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[260px_minmax(0,1fr)] lg:items-stretch">
        {/* 左侧：sticky 满高栏（移动端退回普通流式布局，避免双滚动条） */}
        <aside className="flex flex-col rounded-md border border-line bg-surface p-3 lg:sticky lg:top-[84px] lg:h-[calc(100vh-104px)] lg:min-h-0 lg:overflow-hidden">
          <div className="shrink-0 space-y-2">
            <div className="relative">
              <Input
                ref={filterRef}
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setHighlightIndex(0);
                }}
                onKeyDown={(e) => {
                  if (e.key === "ArrowDown") {
                    e.preventDefault();
                    setHighlightIndex((i) => Math.min(flatFiltered.length - 1, i + 1));
                  } else if (e.key === "ArrowUp") {
                    e.preventDefault();
                    setHighlightIndex((i) => Math.max(0, i - 1));
                  } else if (e.key === "Enter") {
                    e.preventDefault();
                    const target = flatFiltered[highlightIndex] ?? flatFiltered[0];
                    if (target) switchTool(target.id, true);
                  } else if (e.key === "Escape") {
                    if (query) {
                      setQuery("");
                      setHighlightIndex(0);
                    } else {
                      filterRef.current?.blur();
                    }
                  }
                }}
                placeholder="过滤工具名称 / 关键词…"
                aria-label="过滤在线工具"
                className="h-9 pr-12 text-13"
              />
              <kbd className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 rounded-xs border border-line bg-subtle px-1.5 py-0.5 font-mono text-[10px] text-ink-muted">
                Ctrl K
              </kbd>
            </div>
            {query ? (
              <p className="text-12 text-ink-muted">
                匹配 {flatFiltered.length} 个工具
                <button
                  type="button"
                  onClick={() => setQuery("")}
                  className="ml-2 text-primary hover:underline"
                >
                  清除
                </button>
              </p>
            ) : null}
          </div>

          {/* 分组导航滚动区 */}
          <nav
            aria-label="在线工具分组"
            className="mt-3 max-h-[260px] min-h-0 space-y-3 overflow-y-auto pr-1 lg:max-h-none lg:flex-1"
          >
            {filteredGroups.map((group) => (
              <div key={group.id} className="space-y-0.5">
                <p className="px-2 pb-1 pt-1 text-12 font-semibold text-ink-secondary">
                  {group.label}
                  <span className="ml-1.5 font-normal text-ink-muted">{group.tools.length}</span>
                </p>
                {group.tools.map((tool) => {
                  const active = tool.id === activeId;
                  const highlighted =
                    flatFiltered[highlightIndex]?.id === tool.id && query.trim() !== "";
                  return (
                    <button
                      key={tool.id}
                      type="button"
                      onClick={() => switchTool(tool.id)}
                      aria-current={active ? "page" : undefined}
                      className={cn(
                        "flex w-full items-center justify-between gap-2 rounded-sm border-l-2 px-2.5 py-1.5 text-left text-13 transition-colors",
                        active
                          ? "border-primary bg-primary/12 font-medium text-ink"
                          : highlighted
                            ? "border-primary/60 bg-subtle text-ink"
                            : "border-transparent text-ink-secondary hover:bg-subtle hover:text-ink",
                      )}
                    >
                      <span className="truncate">{tool.name}</span>
                      {mounted && favorites.includes(tool.id) ? (
                        <span className="shrink-0 text-11 text-primary" aria-label="已收藏">
                          ★
                        </span>
                      ) : null}
                    </button>
                  );
                })}
              </div>
            ))}
            {filteredGroups.length === 0 ? (
              <p className="px-2 py-4 text-13 text-ink-muted">
                没有匹配「{query}」的工具，换个关键词试试。
              </p>
            ) : null}
          </nav>

          {/* 最近使用 + 统计 */}
          <div className="mt-3 shrink-0 space-y-2.5 border-t border-line pt-3">
            <div>
              <p className="mb-1.5 text-12 font-medium text-ink-secondary">最近使用</p>
              {mounted && recent.filter((id) => id !== activeId).length > 0 ? (
                <div className="flex flex-wrap gap-1.5">
                  {recent
                    .filter((id) => id !== activeId)
                    .slice(0, 5)
                    .map((id) => (
                      <button
                        key={id}
                        type="button"
                        onClick={() => switchTool(id)}
                        className="max-w-full truncate rounded-xs border border-line bg-surface px-2 py-0.5 text-12 text-ink-secondary hover:border-primary hover:text-ink"
                      >
                        {getToolMeta(id).name}
                      </button>
                    ))}
                </div>
              ) : (
                <p className="text-12 text-ink-muted">
                  {mounted ? "切换工具后自动记录最近使用" : "—"}
                </p>
              )}
            </div>
            <div className="rounded-sm bg-subtle px-2.5 py-2 text-12 text-ink-secondary">
              <p>
                共 <strong className="font-mono text-ink">{TOOL_COUNT}</strong> 个工具 ·{" "}
                <strong className="font-mono text-ink">{TOOL_GROUPS.length}</strong> 大分组
              </p>
              <p className="mt-0.5 text-ink-muted">
                已收藏 {mounted ? favorites.length : 0} 个 · 全部本地离线计算
              </p>
            </div>
          </div>
        </aside>

        {/* 右侧：当前工具卡片 */}
        <Card id="tool-active-panel" className="min-h-[660px]">
          <CardHeader className="border-b border-line pb-4">
            <p className="text-12 text-primary">{activeGroupLabel}</p>
            <CardTitle className="text-xl">{activeMeta.name}</CardTitle>
            <CardDescription>{activeMeta.description}</CardDescription>
          </CardHeader>
          <CardContent className="flex-1 py-4">
            <ActiveComponent />
          </CardContent>
          <div className="mt-auto flex flex-col gap-3 border-t border-line px-4 py-3.5 xl:flex-row xl:items-center xl:justify-between">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-12 text-ink-muted">相关工具</span>
              {related.map((tool) => (
                <button
                  key={tool.id}
                  type="button"
                  onClick={() => switchTool(tool.id)}
                  className="rounded-sm border border-line bg-surface px-2.5 py-1 text-12 text-ink-secondary transition-colors hover:border-primary hover:text-ink"
                >
                  {tool.name}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-2">
              <Button
                size="sm"
                variant={isFavorite ? "secondary" : "outline"}
                onClick={toggleFavorite}
                aria-pressed={isFavorite}
              >
                {isFavorite ? "★ 已收藏" : "☆ 收藏"}
              </Button>
              <Button size="sm" variant="outline" onClick={() => void copyCurrentLink()}>
                {copiedLink ? "链接已复制" : "复制链接"}
              </Button>
            </div>
          </div>
        </Card>
      </div>

      {/* 页面底部快捷键说明与建议入口 */}
      <section
        aria-label="快捷键与反馈"
        className="flex flex-col gap-4 rounded-md border border-line bg-surface px-4 py-3.5 text-12 text-ink-secondary md:flex-row md:items-center md:justify-between"
      >
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <span className="font-medium text-ink">快捷键</span>
          <span className="flex items-center gap-1.5">
            <kbd className="rounded-xs border border-line bg-subtle px-1.5 py-0.5 font-mono">
              Ctrl/⌘ + K
            </kbd>{" "}
            聚焦过滤框
          </span>
          <span className="flex items-center gap-1.5">
            <kbd className="rounded-xs border border-line bg-subtle px-1.5 py-0.5 font-mono">
              ↑ / ↓
            </kbd>{" "}
            选择工具
          </span>
          <span className="flex items-center gap-1.5">
            <kbd className="rounded-xs border border-line bg-subtle px-1.5 py-0.5 font-mono">
              Enter
            </kbd>{" "}
            切换
          </span>
          <span className="flex items-center gap-1.5">
            <kbd className="rounded-xs border border-line bg-subtle px-1.5 py-0.5 font-mono">
              Esc
            </kbd>{" "}
            清空 / 失焦
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <span>工具使用建议或希望收录新的在线工具？</span>
          <Link href="/submit" className="font-medium text-primary hover:underline">
            提交资源 / 反馈 →
          </Link>
        </div>
      </section>
    </div>
  );
}
