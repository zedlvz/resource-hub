"use client";

import { useEffect, useRef } from "react";

type Props = {
  id: string;
  kicker: string;
  title: string;
  children: React.ReactNode;
  className?: string;
};

/**
 * 详情章节卡（实色深底压住背景）：
 * 主标题 h2 与正文始终 opacity:1（全页截图、打印、非滚动定位绝不出现空白）；
 * 仅对首屏下方章节的 kicker 眉标与细分隔线做 320ms 轻入场，结束后清理内联样式；reduced-motion 完全不启用。
 */
export function ResourceChapter({ id, kicker, title, children, className }: Props) {
  const kickerRef = useRef<HTMLParagraphElement | null>(null);

  useEffect(() => {
    const el = kickerRef.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const rect = el.getBoundingClientRect();
    if (rect.top < window.innerHeight * 0.88) return;

    el.style.opacity = "0.35";
    el.style.transform = "translate3d(0, 6px, 0)";

    let timer: ReturnType<typeof setTimeout> | null = null;
    const io = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        io.disconnect();
        el.style.transitionProperty = "opacity, transform";
        el.style.transitionDuration = "320ms";
        el.style.transitionTimingFunction = "cubic-bezier(0.22, 1, 0.36, 1)";
        el.style.opacity = "1";
        el.style.transform = "translate3d(0, 0, 0)";
        timer = setTimeout(() => {
          el.style.opacity = "";
          el.style.transform = "";
          el.style.transitionProperty = "";
          el.style.transitionDuration = "";
          el.style.transitionTimingFunction = "";
        }, 360);
      },
      { threshold: 0.08, rootMargin: "0px 0px -24px 0px" },
    );
    io.observe(el);

    return () => {
      io.disconnect();
      if (timer) clearTimeout(timer);
      el.style.opacity = "";
      el.style.transform = "";
      el.style.transitionProperty = "";
      el.style.transitionDuration = "";
      el.style.transitionTimingFunction = "";
    };
  }, []);

  return (
    <section id={id} data-chapter-block="" aria-labelledby={`${id}-heading`} className={className}>
      <div className="space-y-2.5">
        <p ref={kickerRef} className="lab-font-mono text-[10px] tracking-[0.28em] text-white/45">
          {kicker}
        </p>
        <h2
          id={`${id}-heading`}
          className="text-[clamp(26px,3vw,38px)] font-light leading-[1.1] tracking-[-0.025em] text-white"
        >
          {title}
        </h2>
        <div aria-hidden="true" className="h-px w-10 bg-white/25" />
      </div>
      <div className="mt-6 space-y-5">{children}</div>
    </section>
  );
}
