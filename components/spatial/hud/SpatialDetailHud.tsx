"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

import { BackToListLink } from "@/components/resources/BackToListLink";
import { ResourceQuickActions } from "@/components/resources/detail/ResourceQuickActions";
import { detailNavRegister, detailNavStep } from "@/components/spatial/detailNav";
import { useSpatial } from "@/components/spatial/SpatialProvider";
import { ButtonPathLight } from "@/components/ui/ButtonPathLight";
import type { FocusVisualMode } from "@/components/spatial/types";

type Props = {
  item: {
    id: string;
    name: string;
    tagline: string;
    categorySlug: string;
    categoryName: string;
    resourceType: string;
    version: string | null;
    status: string;
  };
  links: { label: string; url: string }[];
  isLoggedIn: boolean;
  isFavorited: boolean;
  favoritesCount: number;
  index: number;
  total: number;
  prevHref: string | null;
  nextHref: string | null;
  /** 同分类资源 id 顺序（序列化为逗号串，供键盘/点击/加载兜底共享步进） */
  siblingKey: string;
};

/** 详情 FOCUS：左下极简信息块 + 右上上/下一条步进器（无世界配方文字/无换世界按钮） */
export function SpatialDetailHud({
  item,
  links,
  isLoggedIn,
  isFavorited,
  favoritesCount,
  index,
  total,
  prevHref,
  nextHref,
  siblingKey,
}: Props) {
  const router = useRouter();
  const { setFocus, world } = useSpatial();
  const [scrolled, setScrolled] = useState(false);
  const routerRef = useRef(router);
  routerRef.current = router;
  const visualMode: FocusVisualMode = world.motif === 3 ? "B" : "A";
  const ids = siblingKey ? siblingKey.split(",") : [];

  useEffect(() => {
    detailNavRegister(ids, index, (href) => routerRef.current.push(href));
  });

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        if (window.history.length > 1) router.back();
        else router.push("/resources");
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [router]);

  useEffect(() => {
    const update = () => setScrolled(window.scrollY > window.innerHeight * 0.45);
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, []);

  useEffect(() => {
    setFocus({
      id: item.id,
      name: item.name,
      tagline: item.tagline,
      categorySlug: item.categorySlug,
      categoryName: item.categoryName,
      visualMode,
      index,
      total,
      siblingIds: siblingKey ? siblingKey.split(",") : [],
    });
    return () => setFocus(null);
  }, [
    index,
    item.categoryName,
    item.categorySlug,
    item.id,
    item.tagline,
    item.name,
    setFocus,
    siblingKey,
    total,
    visualMode,
  ]);

  const hidden = {
    opacity: scrolled ? 0 : 1,
    visibility: scrolled ? ("hidden" as const) : ("visible" as const),
    pointerEvents: scrolled ? ("none" as const) : ("auto" as const),
  };

  return (
    <>
      <div
        data-spatial-hud-interactive=""
        data-spatial-detail-top=""
        data-hidden={scrolled ? "1" : "0"}
        aria-hidden={scrolled || undefined}
        className="pointer-events-auto fixed right-5 top-[100px] z-[120] flex max-w-[calc(100vw-2.5rem)] flex-wrap items-center justify-end gap-1.5 font-mono text-[10px] uppercase tracking-[0.2em] text-white/65 transition-all duration-300 ease-out sm:right-10"
        style={{ ...hidden, transform: scrolled ? "translateY(-8px)" : "translateY(0)" }}
      >
        <span className="tabular-nums text-white/90">
          {String(index + 1).padStart(2, "0")} / {String(total).padStart(2, "0")}
        </span>
        <span aria-hidden="true" className="text-white/25">
          —
        </span>
        {prevHref ? (
          <button
            type="button"
            aria-label="上一条资源"
            onClick={() => detailNavStep(-1)}
            className="micro-press micro-press-lg inline-flex size-9 items-center justify-center rounded-full border border-white/20 bg-[#080b0d]/70 backdrop-blur-xl transition-colors hover:border-white/60 hover:text-white"
          >
            ←
          </button>
        ) : null}
        {nextHref ? (
          <button
            type="button"
            aria-label="下一条资源"
            onClick={() => detailNavStep(1)}
            className="micro-press micro-press-lg inline-flex size-9 items-center justify-center rounded-full border border-white/20 bg-[#080b0d]/70 backdrop-blur-xl transition-colors hover:border-white/60 hover:text-white"
          >
            →
          </button>
        ) : null}
      </div>

      <div
        data-spatial-hud-interactive=""
        data-spatial-detail-info=""
        data-hidden={scrolled ? "1" : "0"}
        aria-hidden={scrolled || undefined}
        className="pointer-events-auto fixed bottom-14 left-5 z-[115] w-[min(92vw,430px)] space-y-3 transition-all duration-300 ease-out sm:left-10 lg:left-16"
        style={{ ...hidden, transform: scrolled ? "translateY(10px)" : "translateY(0)" }}
      >
        <p className="font-mono text-[9px] uppercase tracking-[0.28em] text-white/50">
          {item.categoryName}
        </p>
        <h1
          id="resource-hero-title"
          className="break-words text-[clamp(24px,3vw,40px)] font-light leading-[1.08] tracking-[-0.03em] text-white drop-shadow-[0_2px_18px_rgba(0,0,0,0.8)]"
        >
          {item.name}
        </h1>
        <p className="max-w-[380px] text-[12px] leading-[1.75] text-white/65">{item.tagline}</p>

        {links.length > 0 ? (
          <div
            data-external-links=""
            className="flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-[10px] uppercase tracking-[0.18em]"
          >
            {links.map((link) => (
              <a
                key={link.label}
                href={link.url}
                target="_blank"
                rel="noopener noreferrer nofollow"
                className="micro-press micro-press-sm relative overflow-hidden rounded-md border border-white/10 bg-white/[0.03] px-2.5 py-1 text-white/75 no-underline transition-colors hover:border-white/35 hover:text-white"
              >
                <span data-button-light-text="" className="relative z-10">
                  {link.label} ↗
                </span>
                <ButtonPathLight />
              </a>
            ))}
          </div>
        ) : null}

        <div className="flex flex-wrap items-center gap-2 pt-1.5">
          <BackToListLink className="spatial-pill" />
          <div className="spatial-tool-capsule rounded-full border border-white/15 bg-[#080b0d]/60 px-1.5 backdrop-blur-xl">
            <ResourceQuickActions
              compact
              resourceId={item.id}
              isLoggedIn={isLoggedIn}
              canInteract={item.status === "approved"}
              initialFavorited={isFavorited}
              initialFavoritesCount={favoritesCount}
            />
          </div>
        </div>
      </div>
    </>
  );
}
