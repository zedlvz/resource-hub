"use client";

import Link from "next/link";
import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { gsap } from "gsap";

export interface StaggeredMenuItem {
  label: string;
  link: string;
  ariaLabel?: string;
}

export interface StaggeredMenuProps {
  items?: StaggeredMenuItem[];
  colors?: string[];
  accentColor?: string;
  footer?: React.ReactNode;
  ariaLabel?: string;
  className?: string;
}

const PANEL_ID = "site-mobile-menu";
const OPEN_LAYER_DURATION = 0.12;
const OPEN_LAYER_STAGGER = 0.02;
const OPEN_PANEL_DURATION = 0.18;
const OPEN_ITEM_DURATION = 0.18;
const OPEN_ITEM_STAGGER = 0.015;

const prefersReduced = () =>
  typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

function collectParts(panel: HTMLElement | null, preContainer: HTMLDivElement | null) {
  const layers = preContainer
    ? Array.from(preContainer.querySelectorAll<HTMLElement>(".sm-prelayer"))
    : [];
  const labelEls = panel
    ? Array.from(panel.querySelectorAll<HTMLElement>(".sm-panel-itemLabel"))
    : [];
  return { panel, layers, labelEls };
}

/**
 * React Bits StaggeredMenu（MIT）适配版：
 * 只保留触发按钮 + fixed 侧滑面板；无自带 Logo / 页头 / 社交区；
 * 交错时序总时长 ≤ 250ms，prefers-reduced-motion 下即时开关。
 */
export const StaggeredMenu: React.FC<StaggeredMenuProps> = ({
  items = [],
  colors = ["var(--border-strong)", "var(--surface)"],
  accentColor = "var(--primary)",
  footer,
  ariaLabel = "导航菜单",
  className = "",
}) => {
  const [open, setOpen] = useState(false);
  const openRef = useRef(false);
  const busyRef = useRef(false);

  const rootRef = useRef<HTMLDivElement | null>(null);
  const panelRef = useRef<HTMLElement | null>(null);
  const preLayersRef = useRef<HTMLDivElement | null>(null);
  const plusHRef = useRef<HTMLSpanElement | null>(null);
  const plusVRef = useRef<HTMLSpanElement | null>(null);
  const toggleBtnRef = useRef<HTMLButtonElement | null>(null);
  const timelineRef = useRef<gsap.core.Timeline | null>(null);

  const layerColors = colors.slice(0, 4);

  useLayoutEffect(() => {
    const { panel, layers, labelEls } = collectParts(panelRef.current, preLayersRef.current);
    if (panel) gsap.set([panel, ...layers], { xPercent: 100 });
    gsap.set(labelEls, { yPercent: 140, rotate: 8, opacity: 1 });
    gsap.set(plusHRef.current, { rotate: 0, transformOrigin: "50% 50%" });
    gsap.set(plusVRef.current, { rotate: 90, transformOrigin: "50% 50%" });
  }, []);

  useEffect(() => {
    return () => {
      timelineRef.current?.kill();
    };
  }, []);

  const animateIcon = useCallback((opening: boolean) => {
    const h = plusHRef.current;
    const v = plusVRef.current;
    if (!h || !v) return;
    if (prefersReduced()) {
      gsap.set(h, { rotate: opening ? 45 : 0 });
      gsap.set(v, { rotate: opening ? 45 : 90 });
      return;
    }
    gsap.to(h, { rotate: opening ? 45 : 0, duration: 0.18, ease: "power3.out", overwrite: "auto" });
    gsap.to(v, {
      rotate: opening ? 45 : 90,
      duration: 0.18,
      ease: "power3.out",
      overwrite: "auto",
    });
  }, []);

  const playOpen = useCallback(() => {
    const { panel, layers, labelEls } = collectParts(panelRef.current, preLayersRef.current);
    if (!panel) {
      busyRef.current = false;
      return;
    }
    timelineRef.current?.kill();
    if (prefersReduced()) {
      gsap.set([...layers, panel], { xPercent: 0 });
      gsap.set(labelEls, { yPercent: 0, rotate: 0, opacity: 1 });
      busyRef.current = false;
      return;
    }
    const tl = gsap.timeline({
      paused: true,
      onComplete: () => {
        busyRef.current = false;
      },
    });
    layers.forEach((layer, index) => {
      tl.fromTo(
        layer,
        { xPercent: 100 },
        { xPercent: 0, duration: OPEN_LAYER_DURATION, ease: "power3.out" },
        index * OPEN_LAYER_STAGGER,
      );
    });
    const panelStart = layers.length ? (layers.length - 1) * OPEN_LAYER_STAGGER : 0;
    tl.fromTo(
      panel,
      { xPercent: 100 },
      { xPercent: 0, duration: OPEN_PANEL_DURATION, ease: "power3.out" },
      panelStart,
    );
    tl.to(
      labelEls,
      {
        yPercent: 0,
        rotate: 0,
        opacity: 1,
        duration: OPEN_ITEM_DURATION,
        ease: "power3.out",
        stagger: { each: OPEN_ITEM_STAGGER, from: "start" },
      },
      0,
    );
    timelineRef.current = tl;
    tl.play(0);
  }, []);

  const playClose = useCallback(() => {
    const { panel, layers, labelEls } = collectParts(panelRef.current, preLayersRef.current);
    if (!panel) {
      busyRef.current = false;
      return;
    }
    timelineRef.current?.kill();
    if (prefersReduced()) {
      gsap.set([...layers, panel], { xPercent: 100 });
      gsap.set(labelEls, { yPercent: 140, rotate: 8, opacity: 1 });
      busyRef.current = false;
      return;
    }
    const tl = gsap.timeline({
      paused: true,
      onComplete: () => {
        busyRef.current = false;
      },
    });
    tl.to(labelEls, { opacity: 0, yPercent: 60, duration: 0.1, ease: "power2.in" }, 0);
    tl.to([...layers, panel], { xPercent: 100, duration: 0.14, ease: "power3.in" }, 0);
    tl.set(labelEls, { yPercent: 140, rotate: 8, opacity: 1 });
    timelineRef.current = tl;
    tl.play(0);
  }, []);

  const closeMenu = useCallback(() => {
    if (!openRef.current) return;
    openRef.current = false;
    busyRef.current = true;
    setOpen(false);
    animateIcon(false);
    playClose();
  }, [animateIcon, playClose]);

  const toggleMenu = useCallback(() => {
    if (busyRef.current) return;
    const target = !openRef.current;
    openRef.current = target;
    busyRef.current = true;
    setOpen(target);
    animateIcon(target);
    if (target) playOpen();
    else playClose();
  }, [animateIcon, playOpen, playClose]);

  useEffect(() => {
    if (!open) return undefined;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      closeMenu();
      toggleBtnRef.current?.focus();
    };
    const onPointerDown = (event: PointerEvent) => {
      const target = event.target as Node;
      if (panelRef.current?.contains(target) || rootRef.current?.contains(target)) return;
      closeMenu();
    };
    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("pointerdown", onPointerDown);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("pointerdown", onPointerDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [open, closeMenu]);

  return (
    <div
      ref={rootRef}
      className={`relative z-50 inline-flex ${className}`}
      style={{ ["--sm-accent" as string]: accentColor } as React.CSSProperties}
    >
      <button
        ref={toggleBtnRef}
        type="button"
        className="relative z-30 inline-flex h-11 min-w-11 items-center justify-center gap-1.5 rounded-md border border-line bg-surface px-2.5 text-13 font-medium text-ink transition-colors duration-120 hover:border-line-strong focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-surface"
        aria-label={open ? "关闭菜单" : "打开菜单"}
        aria-expanded={open}
        aria-controls={PANEL_ID}
        onClick={toggleMenu}
      >
        <span aria-hidden="true">{open ? "关闭" : "菜单"}</span>
        <span
          className="relative inline-flex h-3.5 w-3.5 shrink-0 items-center justify-center"
          aria-hidden="true"
        >
          <span
            ref={plusHRef}
            className="absolute left-0 top-[6px] h-0.5 w-full rounded-sm bg-current [will-change:transform]"
          />
          <span
            ref={plusVRef}
            className="absolute left-[6px] top-0 h-full w-0.5 rounded-sm bg-current [will-change:transform]"
          />
        </span>
      </button>

      {/* 固定层铺满视口并裁切，滑入/隐藏的层与面板不会撑出横向滚动条。 */}
      <div className="pointer-events-none fixed inset-0 z-10 overflow-hidden">
        <div
          ref={preLayersRef}
          className="absolute inset-y-0 right-0 w-full sm:w-[360px]"
          aria-hidden="true"
        >
          {layerColors.map((color, index) => (
            <div
              key={index}
              className="sm-prelayer absolute inset-0"
              style={{ background: color }}
            />
          ))}
        </div>

        <aside
          id={PANEL_ID}
          ref={panelRef}
          className={`absolute right-0 top-0 z-20 flex h-full w-full flex-col overflow-y-auto border-l border-line bg-surface pb-6 pl-5 pr-5 pt-20 sm:w-[360px] ${
            open ? "pointer-events-auto" : "pointer-events-none"
          }`}
          aria-label={ariaLabel}
          aria-hidden={!open}
        >
          <ul className="m-0 flex list-none flex-col gap-1 p-0" role="list">
            {items.length ? (
              items.map((item, index) => (
                <li className="overflow-hidden" key={item.label + index}>
                  <Link
                    href={item.link}
                    aria-label={item.ariaLabel ?? item.label}
                    tabIndex={open ? 0 : -1}
                    onClick={closeMenu}
                    className="inline-flex min-h-11 w-full items-center rounded-md px-1 text-2xl font-semibold leading-tight text-ink transition-colors duration-120 hover:bg-subtle hover:text-primary active:bg-subtle"
                  >
                    <span className="sm-panel-itemLabel inline-block [transform-origin:50%_100%] will-change-transform">
                      {item.label}
                    </span>
                  </Link>
                </li>
              ))
            ) : (
              <li className="min-h-11 px-1 text-13 text-ink-muted" aria-hidden="true">
                暂无导航项
              </li>
            )}
          </ul>
          {footer ? (
            <div className="mt-auto border-t border-line pt-4 [&_button]:h-11 [&_button]:w-full [&_button]:justify-start [&_button]:px-1">
              {footer}
            </div>
          ) : null}
        </aside>
      </div>
    </div>
  );
};

export default StaggeredMenu;
