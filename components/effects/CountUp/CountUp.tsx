"use client";

import { animate, cubicBezier, useInView, useReducedMotion } from "motion/react";
import { useEffect, useRef, type CSSProperties } from "react";

import { cn } from "@/lib/utils";

/**
 * 源自 React Bits（MIT）TextAnimations/CountUp（count 模式）：
 * - 去掉 roll / compact / 悬停重播等未用分支，仅保留入场计数；
 * - 默认 600ms、easeOut，进入视口触发一次；
 * - prefers-reduced-motion 与无 JS 时直接显示终值；数字使用 tabular-nums。
 */

export interface CountUpProps {
  to: number;
  from?: number;
  duration?: number;
  decimals?: number;
  prefix?: string;
  suffix?: string;
  separator?: string;
  className?: string;
  style?: CSSProperties;
}

const easeOut = cubicBezier(0.33, 1, 0.68, 1);
const clamp01 = (value: number) => Math.min(1, Math.max(0, value));

function formatNumber(value: number, decimals: number, separator: string) {
  const fixed = Math.abs(value).toFixed(decimals);
  const [int, frac = ""] = fixed.split(".");
  const grouped = separator ? int.replace(/\B(?=(\d{3})+(?!\d))/g, separator) : int;
  const sign = value < 0 && Number(fixed) !== 0 ? "-" : "";
  return `${sign}${grouped}${frac ? `.${frac}` : ""}`;
}

export function CountUp({
  to,
  from = 0,
  duration = 0.6,
  decimals = 0,
  prefix = "",
  suffix = "",
  separator = "",
  className,
  style,
}: CountUpProps) {
  const ref = useRef<HTMLSpanElement>(null);
  const fallbackTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const inView = useInView(ref, { once: true, margin: "0px" });
  const reduce = useReducedMotion();
  const format = (value: number) => `${prefix}${formatNumber(value, decimals, separator)}${suffix}`;

  // 客户端挂载后先回到起始值；若 800ms 内视口回调未触发则回退显示终值，避免停留在 0。
  useEffect(() => {
    if (!reduce && ref.current && !inView) {
      ref.current.textContent = format(from);
      fallbackTimer.current = setTimeout(() => {
        if (ref.current) ref.current.textContent = format(to);
      }, 800);
    }
    return () => {
      if (fallbackTimer.current) clearTimeout(fallbackTimer.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const node = ref.current;
    if (!node || !inView) return;
    if (fallbackTimer.current) clearTimeout(fallbackTimer.current);
    if (reduce) {
      node.textContent = format(to);
      return;
    }
    const controls = animate(0, duration, {
      duration,
      ease: "linear",
      onUpdate: (t) => {
        const value = from + (to - from) * easeOut(clamp01(t / Math.max(duration, 0.001)));
        node.textContent = format(value);
      },
      onComplete: () => {
        node.textContent = format(to);
      },
    });
    return () => {
      controls.stop();
      node.textContent = format(to);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [inView, reduce, to, from, duration, decimals, prefix, suffix, separator]);

  return (
    <span ref={ref} className={cn("tabular-nums", className)} style={style}>
      {format(to)}
    </span>
  );
}

export default CountUp;
