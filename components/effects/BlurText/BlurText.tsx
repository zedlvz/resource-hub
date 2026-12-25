"use client";

import type { CSSProperties } from "react";

import { cn } from "@/lib/utils";

/**
 * 源自 React Bits（MIT）TextAnimations/BlurText（words + blur 入场）：
 * - 按空格切分词块，逐词 180ms 轻模糊上浮；总时长约 240ms，词间错峰 30ms；
 * - 改用 CSS keyframes（tailwind blur-in），SSR 与无 JS 时最终态完整可读；
 * - prefers-reduced-motion 由全局规则收敛为静态；颜色继承父级 --ink，不做逐字/打字机/霓虹。
 */

export interface BlurTextProps {
  text: string;
  className?: string;
  /** 词间错峰（ms） */
  delay?: number;
  /** 每词动画时长（ms） */
  duration?: number;
}

export function BlurText({ text, className, delay = 30, duration = 180 }: BlurTextProps) {
  const words = text.split(" ").filter(Boolean);

  return (
    <span
      className={cn("inline-flex flex-wrap items-baseline", className)}
      data-blur-text=""
      style={{ "--blur-duration": `${duration}ms` } as CSSProperties}
    >
      <span className="sr-only">{text}</span>
      {words.map((word, index) => (
        <span key={`${word}-${index}`} className="inline-flex" aria-hidden="true">
          <span
            className="inline-block animate-blur-in will-change-[transform,filter,opacity]"
            style={{ animationDelay: `${index * delay}ms` }}
          >
            {word}
          </span>
          {index < words.length - 1 ? <span className="inline-block">&nbsp;</span> : null}
        </span>
      ))}
    </span>
  );
}

export default BlurText;
