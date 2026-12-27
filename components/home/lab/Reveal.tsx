"use client";

import { useEffect, useRef } from "react";

type RevealProps = {
  children: React.ReactNode;
  className?: string;
  delay?: number;
  distance?: number;
};

/**
 * 滚动渐显（SSR 默认完全可见，不在首帧设置 opacity:0）：
 * 客户端挂载后仅对当前视口下方的元素做 8px 轻量入场，进入视口播放一次，结束后清回 transform:none。
 */
export function Reveal({ children, className, delay = 0, distance = 8 }: RevealProps) {
  const ref = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const rect = el.getBoundingClientRect();
    if (rect.top < window.innerHeight * 0.88) return;

    const offset = Math.min(Math.max(distance, 0), 8);
    let timer: ReturnType<typeof setTimeout> | null = null;
    el.style.opacity = "0";
    el.style.transform = `translate3d(0, ${offset}px, 0)`;

    const io = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        io.disconnect();
        el.style.transitionProperty = "opacity, transform";
        el.style.transitionDuration = "300ms";
        el.style.transitionTimingFunction = "cubic-bezier(0.22, 1, 0.36, 1)";
        el.style.transitionDelay = `${Math.min(delay, 120)}ms`;
        el.style.opacity = "1";
        el.style.transform = "translate3d(0, 0, 0)";
        timer = setTimeout(
          () => {
            el.style.opacity = "";
            el.style.transform = "";
            el.style.transitionProperty = "";
            el.style.transitionDuration = "";
            el.style.transitionTimingFunction = "";
            el.style.transitionDelay = "";
          },
          360 + Math.min(delay, 120),
        );
      },
      { threshold: 0.08, rootMargin: "0px 0px -24px 0px" },
    );
    io.observe(el);
    return () => {
      io.disconnect();
      if (timer) clearTimeout(timer);
      el.style.opacity = "";
      el.style.transform = "";
    };
  }, [delay, distance]);

  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  );
}
