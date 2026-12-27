"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

import { Pagination } from "@/components/Pagination";
import { useSpatial } from "@/components/spatial/SpatialProvider";
import type { SpatialCardItem } from "@/components/spatial/types";
import { Button } from "@/components/ui/button";
import { ButtonPathLight } from "@/components/ui/ButtonPathLight";
import { EmptyState } from "@/components/ui/empty-state";
import type { FilterValues } from "@/components/ResourceFilters";

const GLYPHS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789/.-";
const SLOT_COUNT = 7;

function useTitleDecode(title: string, decodeKey: number) {
  const [text, setText] = useState(title);
  useEffect(() => {
    if (decodeKey === 0) return;
    let frame = 0;
    const timer = window.setInterval(() => {
      frame += 1;
      const locked = Math.floor((frame / 11) * title.length);
      setText(
        title
          .split("")
          .map((ch, i) =>
            i < locked || ch === " " ? ch : GLYPHS[Math.floor(Math.random() * GLYPHS.length)],
          )
          .join(""),
      );
      if (frame >= 11) {
        window.clearInterval(timer);
        setText(title);
      }
    }, 34);
    return () => window.clearInterval(timer);
  }, [decodeKey, title]);
  return text;
}

function SpatialHitSlot({
  slot,
  item,
  register,
  onEnter,
  onLeave,
  shouldSuppress,
  onFlight,
}: {
  slot: number;
  item: SpatialCardItem | null;
  register: (slot: number, el: HTMLAnchorElement | null) => void;
  onEnter: (id: string) => void;
  onLeave: () => void;
  shouldSuppress: () => boolean;
  onFlight: (el: HTMLAnchorElement | null) => void;
}) {
  const [decodeKey, setDecodeKey] = useState(0);
  const decoded = useTitleDecode(item?.name ?? "", decodeKey);
  const id = item?.id ?? null;

  return (
    <Link
      ref={(el) => register(slot, el)}
      href={item?.href ?? "/resources"}
      prefetch={false}
      data-spatial-hit-card={id ?? undefined}
      data-slot-index={slot}
      aria-hidden={!item}
      tabIndex={item ? 0 : -1}
      onMouseEnter={() => {
        if (!id) return;
        onEnter(id);
        setDecodeKey((k) => k + 1);
      }}
      onMouseLeave={onLeave}
      onFocus={() => id && onEnter(id)}
      onBlur={onLeave}
      onClick={(e) => {
        if (
          !item ||
          shouldSuppress() ||
          e.metaKey ||
          e.ctrlKey ||
          e.shiftKey ||
          e.altKey ||
          e.button !== 0
        ) {
          e.preventDefault();
          return;
        }
        onFlight(e.currentTarget);
      }}
      className="absolute left-0 top-0 block cursor-pointer rounded-[24px] opacity-0 outline-none focus-visible:opacity-100 focus-visible:ring-2 focus-visible:ring-cyan-200/80"
      style={{
        width: "320px",
        height: "240px",
        transformOrigin: "0 0",
        willChange: "transform, opacity",
        pointerEvents: "none",
      }}
    >
      <span className="sr-only">{item ? `${item.name} — ${decoded}` : ""}</span>
    </Link>
  );
}

function Spatial2DCard({ item }: { item: SpatialCardItem }) {
  const [decodeKey, setDecodeKey] = useState(0);
  const decoded = useTitleDecode(item.name, decodeKey);
  return (
    <Link
      href={item.href}
      prefetch={false}
      onMouseEnter={() => setDecodeKey((k) => k + 1)}
      className="spatial-2d-card group relative flex min-h-[168px] flex-col justify-between overflow-hidden rounded-2xl border border-white/15 p-5 backdrop-blur-xl transition-all duration-300 hover:-translate-y-1 hover:border-white/45 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
    >
      <span className="relative z-10 font-mono text-[9px] uppercase tracking-[0.26em] text-white/55">
        {item.categoryName}
      </span>
      <span className="relative z-10">
        <span className="block break-words text-lg font-medium tracking-tight text-white">
          {decoded}
        </span>
        <span className="mt-1 block line-clamp-2 text-xs leading-relaxed text-white/60">
          {item.tagline}
        </span>
      </span>
    </Link>
  );
}

type Props = {
  cards: SpatialCardItem[];
  ringItems: SpatialCardItem[];
  total: number;
  page: number;
  pageSize: number;
  values: FilterValues;
  activeLabels: string[];
  hasFilters: boolean;
  sortLabel: string;
};

export function SpatialGalleryResults({
  cards,
  ringItems,
  total,
  page,
  pageSize,
  values,
  activeLabels,
  hasFilters,
  sortLabel,
}: Props) {
  const router = useRouter();
  const {
    setCards,
    setActiveCard,
    subscribeCardRects,
    shouldSuppressCardClick,
    view2d,
    triggerFlight,
    pickCategoryWorld,
  } = useSpatial();
  const nodes = useRef(new Map<number, HTMLAnchorElement>());
  const slotIdsRef = useRef<(string | null)[]>(new Array(SLOT_COUNT).fill(null));
  const ringRef = useRef(ringItems);
  ringRef.current = ringItems;
  const prevCategoryRef = useRef<string | null>(null);
  const [slotItems, setSlotItems] = useState<(SpatialCardItem | null)[]>(() =>
    new Array(SLOT_COUNT).fill(null),
  );
  const [activeId, setActiveId] = useState<string | null>(null);
  const activeRef = useRef<string | null>(null);
  const [explored, setExplored] = useState<{ n: number; total: number } | null>(null);

  // 初次挂载的重 roll 统一由 SpatialProvider 负责，这里只记基准分类，避免父子双重随机导致撞车
  useEffect(() => {
    const cat = values.category || "";
    if (prevCategoryRef.current === null) {
      prevCategoryRef.current = cat;
      return;
    }
    if (prevCategoryRef.current !== cat) {
      prevCategoryRef.current = cat;
      pickCategoryWorld(cat);
    }
  }, [pickCategoryWorld, values.category]);

  useEffect(() => {
    const read = () => {
      try {
        const raw = JSON.parse(window.localStorage.getItem("rh-explored-ids") || "[]") as unknown;
        const ids = Array.isArray(raw) ? raw.filter((v): v is string => typeof v === "string") : [];
        setExplored({ n: ids.length, total });
      } catch {
        setExplored({ n: 0, total });
      }
    };
    read();
    window.addEventListener("storage", read);
    return () => window.removeEventListener("storage", read);
  }, [total]);

  const randomWalk = () => {
    if (ringItems.length === 0) return;
    const others = ringItems.filter((c) => c.id !== activeId);
    const pool = others.length > 0 ? others : ringItems;
    const pick = pool[Math.floor(Math.random() * pool.length)];
    router.push(pick.href);
  };

  const pageCount = Math.max(1, Math.ceil(total / pageSize));
  void pageCount;

  // 3D 卡环数据：完整精简列表 ringItems（不受 20 条分页限制），变化时引擎内 ringOffset/ringTarget 同步归 0
  useEffect(() => {
    setCards(ringItems);
    return () => setCards([]);
  }, [ringItems, setCards]);

  useEffect(() => {
    activeRef.current = null;
    setActiveId(null);
  }, [ringItems]);

  useEffect(() => {
    if (view2d) return;
    return subscribeCardRects((rects) => {
      const bySlot = new Map<number, (typeof rects)[number]>();
      let activeNow: string | null = null;
      for (const r of rects) {
        bySlot.set(r.slot, r);
        if (r.active) activeNow = r.id;
      }
      for (let slot = 0; slot < SLOT_COUNT; slot += 1) {
        const el = nodes.current.get(slot);
        const r = bySlot.get(slot);
        if (!el || !r) {
          if (el) {
            el.style.opacity = "0";
            el.style.pointerEvents = "none";
          }
          continue;
        }
        // 固定 320×240 基准，translate3d + scale 零布局重排；视觉文字由 WebGL 卡面承担
        el.style.transform = `translate3d(${r.x.toFixed(2)}px, ${r.y.toFixed(2)}px, 0) scale(${(r.width / 320).toFixed(4)}, ${(r.height / 240).toFixed(4)})`;
        el.style.zIndex = String(Math.round(1000 - r.z * 100));
        el.style.pointerEvents = "auto";
        el.dataset.active = r.active ? "1" : "0";
      }
      // 仅当槽位绑定 item 变化时更新 React href（跟随一次步进而非每帧）
      const nextIds = Array.from({ length: SLOT_COUNT }, (_, s) => bySlot.get(s)?.id ?? null);
      if (nextIds.some((id, i) => id !== slotIdsRef.current[i])) {
        slotIdsRef.current = nextIds;
        const list = ringRef.current;
        setSlotItems(nextIds.map((id) => (id ? (list.find((it) => it.id === id) ?? null) : null)));
      }
      if (activeNow !== activeRef.current) {
        activeRef.current = activeNow;
        setActiveId(activeNow);
      }
    });
  }, [subscribeCardRects, view2d]);

  const register = (slot: number, el: HTMLAnchorElement | null) => {
    if (el) nodes.current.set(slot, el);
    else nodes.current.delete(slot);
  };

  return (
    <div className="relative w-full" data-spatial-results="">
      {/* 语义化索引：无 JS / 屏幕阅读器 / SEO 可读真实链接（分页 cards） */}
      <div className={view2d ? "hidden" : "sr-only"}>
        <h1>资源列表</h1>
        <p>
          <span data-active-sort-label="">{sortLabel}</span> ·{" "}
          <span data-result-total="">{total}</span> 项匹配
          {activeLabels.length ? ` · ${activeLabels.join("；")}` : ""}
        </p>
        <ul>
          {cards.map((card) => (
            <li key={card.id}>
              <Link href={card.href} prefetch={false}>
                {card.name} — {card.tagline}
              </Link>
            </li>
          ))}
        </ul>
      </div>

      {ringItems.length === 0 ? (
        <div className="pointer-events-auto fixed inset-x-0 top-1/2 z-[90] mx-auto w-[min(92vw,520px)] -translate-y-1/2 rounded-2xl border border-white/15 bg-[#0a0d10]/85 p-8 text-center backdrop-blur-2xl">
          <EmptyState
            kind={hasFilters ? "no-results" : "empty"}
            title={hasFilters ? "没有符合条件的资源" : "暂无已收录资源"}
            description={
              hasFilters
                ? `当前筛选条件：${activeLabels.join("；") || "无"}。`
                : "资源通过审核后会出现在这里。"
            }
            action={
              hasFilters ? (
                <Button
                  asChild
                  variant="outline"
                  className="rounded-full border-white/20 bg-white/[0.06] text-white hover:bg-white/10"
                >
                  <Link href="/resources" prefetch={false}>
                    清除全部筛选
                  </Link>
                </Button>
              ) : undefined
            }
          />
        </div>
      ) : view2d ? (
        <div className="pointer-events-auto grid gap-4 pb-28 pt-28 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {cards.map((card) => (
            <Spatial2DCard key={card.id} item={card} />
          ))}
        </div>
      ) : (
        <>
          <div
            className="pointer-events-none fixed inset-0 z-[60] overflow-hidden"
            data-spatial-hit-layer=""
          >
            {Array.from({ length: SLOT_COUNT }, (_, slot) => (
              <SpatialHitSlot
                key={slot}
                slot={slot}
                item={slotItems[slot]}
                register={register}
                onEnter={(id) => setActiveCard(id)}
                onLeave={() => setActiveCard(null)}
                shouldSuppress={shouldSuppressCardClick}
                onFlight={(el) => {
                  if (!el) return;
                  const r = el.getBoundingClientRect();
                  triggerFlight(new DOMRect(r.left, r.top, r.width, r.height));
                }}
              />
            ))}
          </div>

          <div
            data-gallery-tools=""
            data-spatial-hud-interactive=""
            className="pointer-events-auto fixed right-3 top-[88px] z-[117] flex items-center gap-1.5 font-mono text-[9px] uppercase tracking-[0.16em] text-white/55 sm:right-10"
          >
            <button
              type="button"
              data-random-walk=""
              onClick={randomWalk}
              className="micro-press micro-press-sm relative inline-flex h-8 items-center gap-1.5 overflow-hidden rounded-full border border-white/15 bg-[#080b0e]/55 px-3 text-[9px] tracking-[0.14em] text-white/75 backdrop-blur-xl hover:border-white/50 hover:text-white"
            >
              <span data-button-light-text="" className="relative z-10">
                ↯ 随机穿越
              </span>
              <ButtonPathLight />
            </button>
            <span data-explored="" className="text-[9px] tracking-[0.18em] text-white/35">
              EXPLORED {explored?.n ?? 0} / {explored?.total ?? total}
            </span>
          </div>
        </>
      )}

      {cards.length > 0 && view2d ? (
        <div data-list-pagination="" className="pointer-events-auto pb-24">
          <Pagination
            pathname="/resources"
            params={{
              keyword: values.keyword,
              category: values.category,
              type: values.type,
              platform: values.platform,
              license: values.license,
              sort: values.sort === "latest" ? undefined : values.sort,
            }}
            page={page}
            pageSize={pageSize}
            total={total}
          />
        </div>
      ) : null}
    </div>
  );
}
