"use client";

import { useEffect } from "react";

import { useSpatial } from "../SpatialProvider";

/**
 * 首页 5 幕滚动同步：根据滚动位置切换当前幕（0 首屏随机世界 / 1–4 固定策展世界），
 * 只让当前幕文字块显形（data-home-act.is-active），并通知引擎平滑换景。
 */
export function HomeActSync() {
  const { setAct } = useSpatial();
  useEffect(() => {
    let current = -1;
    const apply = () => {
      const vh = Math.max(window.innerHeight, 1);
      const sections = Array.from(document.querySelectorAll<HTMLElement>("[data-home-act]"));
      if (sections.length === 0) return;
      const raw = Math.max(
        0,
        Math.min(sections.length, Math.floor((window.scrollY + vh * 0.55) / vh)),
      );
      const activeAct = raw === 0 ? 0 : raw;
      if (activeAct === current) return;
      current = activeAct;
      const secIdx = raw - 1;
      sections.forEach((el, i) => {
        const on = i === secIdx;
        el.classList.toggle("is-active", on);
        const body = el.querySelector<HTMLElement>("[data-act-body]");
        if (body) {
          body.style.opacity = on ? "1" : "0";
          body.style.pointerEvents = on ? "auto" : "none";
          body.style.transform = on ? "translateY(0)" : "translateY(16px)";
        }
        el.dataset.active = on ? "1" : "0";
      });
      setAct(activeAct);
    };
    apply();
    window.addEventListener("scroll", apply, { passive: true });
    window.addEventListener("resize", apply);
    return () => {
      window.removeEventListener("scroll", apply);
      window.removeEventListener("resize", apply);
    };
  }, [setAct]);
  return null;
}
