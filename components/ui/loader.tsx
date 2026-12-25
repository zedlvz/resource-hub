"use client";

import type { CSSProperties } from "react";

import { cn } from "@/lib/utils";

/**
 * 源自 React Bits（MIT）Micro/LatticeLoader：
 * - 保留 3×3 点阵循环与完成/失败标记，去掉计时器与英文文案；
 * - 颜色改用语义令牌（--primary / --success / --danger），去掉发光；
 * - 收敛为 3px 单元 / 1.5px 间距，便于嵌入按钮与页面加载占位。
 */

export type LoaderStatus = "working" | "done" | "error";

export interface LoaderProps {
  status?: LoaderStatus;
  /** 可见文案；不传时仅显示点阵（按钮内使用）。 */
  label?: string;
  doneLabel?: string;
  errorLabel?: string;
  cellSize?: number;
  gap?: number;
  className?: string;
  style?: CSSProperties;
}

const PATTERN: (number | null)[] = [0, 1, 2, 7, null, 3, 6, 5, 4];
const UNIT = 90 * 1.2;
const CYCLE = Math.round(8 * UNIT);
const MARKS: Record<Exclude<LoaderStatus, "working">, number[]> = {
  done: [2, 3, 5, 7],
  error: [0, 2, 4, 6, 8],
};

const SPOKEN: Record<LoaderStatus, string> = {
  working: "加载中",
  done: "已完成",
  error: "失败",
};

export function Loader({
  status = "working",
  label = "",
  doneLabel = "已完成",
  errorLabel = "失败",
  cellSize = 3,
  gap = 1.5,
  className,
  style,
}: LoaderProps) {
  const mark = status === "working" ? [] : MARKS[status];
  const visibleLabel = status === "working" ? label : status === "done" ? doneLabel : errorLabel;
  const spoken = status === "working" ? label || SPOKEN.working : visibleLabel;
  // 无可见文案（如按钮内）时作为装饰，由按钮的 aria-busy 承担状态播报。
  const decorative = !label;
  const vars = {
    "--ll-cell": `${cellSize}px`,
    "--ll-gap": `${gap}px`,
    "--ll-cycle": `${CYCLE}ms`,
    "--ll-idle": 0.24,
    "--ll-color": "var(--primary)",
    ...style,
  } as CSSProperties;

  return (
    <span
      role={decorative ? undefined : "status"}
      aria-label={decorative ? undefined : spoken}
      aria-hidden={decorative || undefined}
      data-status={status}
      className={cn("group inline-flex items-center gap-2 leading-none", className)}
      style={vars}
    >
      <span className="grid shrink-0" aria-hidden="true">
        <span className="[grid-area:1/1] grid [grid-template-columns:repeat(3,var(--ll-cell))] gap-[var(--ll-gap)] transition-opacity duration-180 group-data-[status=done]:opacity-0 group-data-[status=error]:opacity-0">
          {PATTERN.map((unit, index) => (
            <span
              key={index}
              className={cn(
                "block h-[var(--ll-cell)] w-[var(--ll-cell)] rounded-sm bg-[var(--ll-color)]",
                unit === null ? "opacity-[0.1]" : "lattice-cell opacity-[var(--ll-idle)]",
              )}
              style={
                unit === null
                  ? undefined
                  : { animationDelay: `${Math.round(unit * UNIT) - CYCLE * 2}ms` }
              }
            />
          ))}
        </span>
        <span className="[grid-area:1/1] grid [grid-template-columns:repeat(3,var(--ll-cell))] gap-[var(--ll-gap)] opacity-0 transition-opacity duration-180 group-data-[status=done]:opacity-100 group-data-[status=error]:opacity-100">
          {PATTERN.map((_, index) => {
            const lit = mark.includes(index);
            return (
              <span
                key={index}
                className={cn(
                  "block h-[var(--ll-cell)] w-[var(--ll-cell)] rounded-sm",
                  lit
                    ? status === "error"
                      ? "bg-danger"
                      : "bg-success"
                    : "bg-[var(--ll-color)] opacity-[0.12]",
                )}
              />
            );
          })}
        </span>
      </span>
      {label ? <span className="text-13 text-ink-secondary">{visibleLabel}</span> : null}
    </span>
  );
}
