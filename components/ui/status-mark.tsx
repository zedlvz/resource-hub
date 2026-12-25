"use client";

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  type CSSProperties,
  type ReactNode,
} from "react";
import { animate, useMotionValue, useReducedMotion } from "motion/react";

import { cn } from "@/lib/utils";

/**
 * 源自 React Bits（MIT）Micro/StatusMark：
 * - 保留虚线圈 → 实线圈 / 勾 / 叉的 morph 动效与不确定进度弧；
 * - 状态色映射项目令牌（待处理 warning / 进行中 primary / 完成 success / 失败 danger / 取消 ink-muted），去除发光与弹跳；
 * - 文案改为中文状态名，默认 16px，动效收敛到 120/180ms。
 */

export type StatusMarkStatus = "pending" | "running" | "done" | "failed" | "cancelled";

export interface StatusMarkProps {
  status?: StatusMarkStatus;
  progress?: number;
  label?: ReactNode;
  size?: number;
  strokeWidth?: number;
  dashes?: number;
  fontSize?: number;
  spinDuration?: number;
  arcLength?: number;
  drawDuration?: number;
  fillOpacity?: number;
  className?: string;
  style?: CSSProperties;
}

const MORPH = { duration: 0.18, ease: [0.77, 0, 0.175, 1] as [number, number, number, number] };
const CHECK = "M7.5 12.25 10.5 15.25 16.75 8.75";
const CROSS = "M8.5 8.5 15.5 15.5M15.5 8.5 8.5 15.5";
const STATUS_COLOR: Record<StatusMarkStatus, string> = {
  pending: "var(--warning)",
  running: "var(--primary)",
  done: "var(--success)",
  failed: "var(--danger)",
  cancelled: "var(--ink-muted)",
};
const SPOKEN: Record<StatusMarkStatus, string> = {
  pending: "待处理",
  running: "进行中",
  done: "已完成",
  failed: "失败",
  cancelled: "已取消",
};

const clamp01 = (value: number) => Math.min(1, Math.max(0, value));
const IDLE_DASH = 0.3;

export function StatusMark({
  status = "pending",
  progress,
  label,
  size = 16,
  strokeWidth = 1.75,
  dashes = 8,
  fontSize = 12,
  spinDuration = 1200,
  arcLength = 0.68,
  drawDuration = 180,
  fillOpacity = 0.08,
  className,
  style,
}: StatusMarkProps) {
  const reduce = useReducedMotion();
  const radius = 10 - strokeWidth / 2;
  const circumference = 2 * Math.PI * radius;
  const period = circumference / Math.max(1, dashes);
  const determinate =
    status === "running" && typeof progress === "number" && Number.isFinite(progress);
  const indeterminate = status === "running" && !determinate;
  const solid = status === "running" || status === "done" || status === "failed";
  const targetArc = indeterminate
    ? clamp01(arcLength)
    : determinate
      ? clamp01(progress as number)
      : 1;

  const mode = useMotionValue(solid ? 1 : 0);
  const arc = useMotionValue(targetArc);
  const travel = useMotionValue(0);
  const ringRef = useRef<SVGCircleElement>(null);
  const geometry = useRef({ circumference, period });
  geometry.current = { circumference, period };
  const generation = useRef(0);

  const writeDash = useCallback(() => {
    const g = geometry.current;
    const m = mode.get();
    const a = arc.get();
    const dash = IDLE_DASH * g.period + (a * g.circumference - IDLE_DASH * g.period) * m;
    const gap =
      (1 - IDLE_DASH) * g.period + ((1 - a) * g.circumference - (1 - IDLE_DASH) * g.period) * m;
    if (ringRef.current) ringRef.current.style.opacity = dash <= 0.01 ? "0" : "";
    ringRef.current?.setAttribute("stroke-dasharray", `${Math.max(0, dash)} ${Math.max(0, gap)}`);
  }, [arc, mode]);

  useLayoutEffect(() => {
    writeDash();
    ringRef.current?.setAttribute("stroke-dashoffset", String(travel.get()));
  }, [circumference, period, travel, writeDash]);

  useEffect(() => {
    const offs = [
      mode.on("change", writeDash),
      arc.on("change", writeDash),
      travel.on("change", (value: number) =>
        ringRef.current?.setAttribute("stroke-dashoffset", String(value)),
      ),
    ];
    return () => {
      offs.forEach((off) => off());
      mode.stop();
      arc.stop();
      travel.stop();
    };
  }, [arc, mode, travel, writeDash]);

  useEffect(() => {
    const g = ++generation.current;
    if (reduce) {
      mode.jump(solid ? 1 : 0);
      arc.jump(targetArc);
      travel.jump(0);
      return;
    }
    if (mode.get() === 0) arc.jump(targetArc);
    animate(mode, solid ? 1 : 0, MORPH);
    animate(arc, targetArc, { type: "spring", duration: 0.18, bounce: 0 });
    if (indeterminate) {
      const t0 = travel.get();
      animate(travel, [t0, t0 - circumference], {
        duration: spinDuration / 1000,
        ease: "linear",
        repeat: Infinity,
      });
      return;
    }
    const unit = determinate ? circumference : period;
    const to = Math.floor(travel.get() / unit) * unit;
    animate(travel, to, { type: "spring", duration: 0.18, bounce: 0 }).then(() => {
      if (generation.current === g) travel.jump(0);
    });
  }, [
    status,
    solid,
    determinate,
    indeterminate,
    targetArc,
    reduce,
    circumference,
    period,
    spinDuration,
    arc,
    mode,
    travel,
  ]);

  const spoken =
    SPOKEN[status] + (determinate ? `，${Math.round(clamp01(progress as number) * 100)}%` : "");
  const hasLabel = label !== undefined && label !== null;

  return (
    <span
      className={cn("group inline-flex items-center leading-none", className)}
      role="status"
      data-status={status}
      style={
        {
          gap: `${Math.round(fontSize * 0.42)}px`,
          "--sm-color": STATUS_COLOR[status],
          "--sm-fill": fillOpacity,
          "--sm-font": `${fontSize}px`,
          "--sm-draw": `${drawDuration}ms`,
          ...style,
        } as CSSProperties
      }
    >
      <svg
        className="shrink-0 overflow-visible [color:var(--sm-color)] [transition:color_180ms_ease]"
        viewBox="0 0 24 24"
        width={size}
        height={size}
        role={hasLabel ? undefined : "img"}
        aria-label={hasLabel ? undefined : spoken}
        aria-hidden={hasLabel || undefined}
      >
        <circle
          className="[fill:currentColor] [stroke:currentColor] [fill-opacity:0] [stroke-opacity:0] [stroke-width:var(--sm-stroke)] [transition:fill-opacity_180ms_ease,stroke-opacity_180ms_ease] group-data-[status=running]:[stroke-opacity:0.2] group-data-[status=done]:[fill-opacity:var(--sm-fill)] group-data-[status=failed]:[fill-opacity:var(--sm-fill)]"
          cx="12"
          cy="12"
          r={radius}
          transform="rotate(-90 12 12)"
          style={{ "--sm-stroke": strokeWidth } as CSSProperties}
        />
        <circle
          ref={ringRef}
          className="fill-none opacity-[0.55] [stroke:currentColor] [stroke-linecap:round] [stroke-width:var(--sm-stroke)] [transition:opacity_180ms_ease] group-data-[status=running]:opacity-80 group-data-[status=done]:opacity-100 group-data-[status=failed]:opacity-100"
          cx="12"
          cy="12"
          r={radius}
          transform="rotate(-90 12 12)"
          style={{ "--sm-stroke": strokeWidth } as CSSProperties}
        />
        <path
          className="fill-none opacity-0 [stroke:currentColor] [stroke-linecap:round] [stroke-linejoin:round] [stroke-width:var(--sm-stroke)] [stroke-dasharray:1_2] [stroke-dashoffset:1.05] [transition:stroke-dashoffset_160ms_ease-out,opacity_0ms_linear_160ms] group-data-[status=done]:opacity-100 group-data-[status=done]:[stroke-dashoffset:0] group-data-[status=done]:[transition:stroke-dashoffset_var(--sm-draw)_ease-out,opacity_0ms_linear] motion-reduce:[stroke-dashoffset:0] motion-reduce:[transition:opacity_180ms_ease]"
          d={CHECK}
          pathLength={1}
          style={{ "--sm-stroke": strokeWidth } as CSSProperties}
        />
        <path
          className="fill-none opacity-0 [stroke:currentColor] [stroke-linecap:round] [stroke-linejoin:round] [stroke-width:var(--sm-stroke)] [stroke-dasharray:1_2] [stroke-dashoffset:1.05] [transition:stroke-dashoffset_160ms_ease-out,opacity_0ms_linear_160ms] group-data-[status=failed]:opacity-100 group-data-[status=failed]:[stroke-dashoffset:0] group-data-[status=failed]:[transition:stroke-dashoffset_var(--sm-draw)_ease-out,opacity_0ms_linear] group-data-[status=cancelled]:opacity-100 group-data-[status=cancelled]:[stroke-dashoffset:0] group-data-[status=cancelled]:[transition:stroke-dashoffset_var(--sm-draw)_ease-out,opacity_0ms_linear] motion-reduce:[stroke-dashoffset:0] motion-reduce:[transition:opacity_180ms_ease]"
          d={CROSS}
          pathLength={1}
          style={{ "--sm-stroke": strokeWidth } as CSSProperties}
        />
      </svg>
      {hasLabel ? (
        <span className="text-ink-secondary [font-size:var(--sm-font)] [font-weight:500]">
          {label}
        </span>
      ) : null}
    </span>
  );
}
