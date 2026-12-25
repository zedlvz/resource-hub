"use client";

import { useEffect, useMemo, useRef, useState } from "react";

import { cn } from "@/lib/utils";

/**
 * 源自 React Bits（MIT）TextAnimations/DecryptedText 的克制裁剪版：
 * - 仅保留「进入视口一次」的字符替换解码，去掉 hover / 循环 / 3D 翻转等分支；
 * - 使用原文字符池，逐字等宽替换，避免中文标签解码时宽度跳动；
 * - 自带 sr-only 原文与 aria-hidden 动画副本；prefers-reduced-motion 直接显示终态；
 * - 计时器在动画完成或卸载时立即清理，全站只在首页「最近收录」一处使用。
 * 许可：React Bits MIT，见同目录 LICENSE-react-bits.md 与仓库根 LICENSE-react-bits.md。
 */

export interface DecryptedTextProps {
  text: string;
  className?: string;
  /** 每次替换的间隔（ms），不低于 16ms。 */
  speed?: number;
  /** 替换轮数；总时长约为 speed × maxIterations。 */
  maxIterations?: number;
}

export function DecryptedText({
  text,
  className,
  speed = 30,
  maxIterations = 7,
}: DecryptedTextProps) {
  const chars = useMemo(() => Array.from(text), [text]);
  const pool = useMemo(() => {
    const unique = Array.from(new Set(chars.filter((char) => !/\s/.test(char))));
    return unique.length > 0 ? unique : chars;
  }, [chars]);
  const rootRef = useRef<HTMLSpanElement>(null);
  const [revealed, setRevealed] = useState(true);
  const [shown, setShown] = useState<string[]>(chars);

  useEffect(() => {
    setRevealed(true);
    setShown(chars);
    const node = rootRef.current;
    if (!node || typeof IntersectionObserver === "undefined") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let timer: ReturnType<typeof setInterval> | undefined;
    let iteration = 0;
    setRevealed(false);

    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        observer.disconnect();
        timer = setInterval(
          () => {
            iteration += 1;
            if (iteration >= maxIterations) {
              if (timer) clearInterval(timer);
              timer = undefined;
              setShown(chars);
              setRevealed(true);
              return;
            }
            setShown(
              chars.map((char, index) =>
                /\s/.test(char)
                  ? char
                  : pool[(index * 7 + iteration * 5 + (char.codePointAt(0) ?? 0)) % pool.length],
              ),
            );
          },
          Math.max(16, speed),
        );
      },
      { threshold: 0.4 },
    );
    observer.observe(node);

    return () => {
      observer.disconnect();
      if (timer) clearInterval(timer);
    };
  }, [chars, maxIterations, pool, speed]);

  return (
    <span ref={rootRef} className={cn("inline-block", className)} data-decrypted-text="">
      <span className="sr-only">{text}</span>
      <span aria-hidden="true" className="inline-flex">
        {chars.map((char, index) => (
          <span key={`${index}-${char}`} className="inline-block text-center">
            {revealed ? char : (shown[index] ?? char)}
          </span>
        ))}
      </span>
    </span>
  );
}

export default DecryptedText;
