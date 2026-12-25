"use client";

import type { ElementType, CSSProperties } from "react";

import { cn } from "@/lib/utils";

/**
 * 源自 React Bits（MIT）TextAnimations/BlurText 的按字入场：
 * - 仅保留「轻模糊上浮」一次入场，按字符切分（中文整句无空格也逐字出现）；
 * - 使用 CSS keyframes（tailwind blur-in）而非 JS 每帧驱动，SSR / 无 JS 时终态可读；
 * - 总时长 = (字数 - 1) × delay + duration，默认 16 字以内控制在 600ms 内；
 * - prefers-reduced-motion 由全局规则收敛为即时终态，不循环、不发光、不渐变。
 * 许可：React Bits MIT，见同目录 LICENSE-react-bits.md 与仓库根 LICENSE-react-bits.md。
 */

export interface BlurTextProps {
  text: string;
  /** 渲染标签，默认 span；页面主标题可传 h1。 */
  as?: ElementType;
  className?: string;
  /** 字间错峰（ms）。 */
  delay?: number;
  /** 单字动画时长（ms）。 */
  duration?: number;
}

export function BlurText({
  text,
  as: Tag = "span",
  className,
  delay = 20,
  duration = 220,
}: BlurTextProps) {
  const chars = Array.from(text);

  return (
    <Tag className={cn("inline-block", className)} data-blur-text="">
      <span className="sr-only">{text}</span>
      <span aria-hidden="true" className="inline-block">
        {chars.map((char, index) => (
          <span
            key={`${index}-${char}`}
            className="inline-block animate-blur-in will-change-[transform,filter,opacity]"
            style={
              {
                animationDelay: `${index * delay}ms`,
                "--blur-duration": `${duration}ms`,
              } as CSSProperties
            }
          >
            {char === " " ? "\u00A0" : char}
          </span>
        ))}
      </span>
    </Tag>
  );
}

export default BlurText;
