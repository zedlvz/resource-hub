"use client";

import { useEffect } from "react";

/**
 * 流式 SSR 详情页锚点定位：目标元素随子 Suspense 挂载后，对当前 URL 的 hash 做一次 scrollIntoView。
 * 仅处理首次挂载与后续 hashchange，不劫持普通页面滚动，遵守目标元素的 scroll-margin。
 */
export function HashAnchorScroll() {
  useEffect(() => {
    const scrollToHash = () => {
      const rawHash = window.location.hash;
      if (!rawHash || rawHash.length < 2) return;
      let id = rawHash.slice(1);
      try {
        id = decodeURIComponent(id);
      } catch {
        // 保留原始 id
      }
      const target = document.getElementById(id);
      if (!target) return;
      target.scrollIntoView({ block: "start", behavior: "auto" });
    };

    const cleanupFns: Array<() => void> = [];
    const frame = requestAnimationFrame(() => {
      scrollToHash();
      // 字体/封面解码导致的布局偏移做一次轻量校准（若用户尚未手动滚动）
      let userScrolled = false;
      const onWheel = () => {
        userScrolled = true;
      };
      window.addEventListener("wheel", onWheel, { once: true, passive: true });
      const timer = window.setTimeout(() => {
        if (!userScrolled) scrollToHash();
        window.removeEventListener("wheel", onWheel);
      }, 350);
      cleanupFns.push(() => {
        window.clearTimeout(timer);
        window.removeEventListener("wheel", onWheel);
      });
    });

    window.addEventListener("hashchange", scrollToHash);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("hashchange", scrollToHash);
      for (const fn of cleanupFns) fn();
    };
  }, []);

  return null;
}
