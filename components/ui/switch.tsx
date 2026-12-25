"use client";

import {
  useEffect,
  useId,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent,
} from "react";
import {
  animate,
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
  useVelocity,
} from "motion/react";

import { cn } from "@/lib/utils";

/**
 * 源自 React Bits（MIT）Micro/SquishSwitch：
 * - 配色改用语义令牌（--surface / --border / --primary），去掉 pill 大圆角与内部发光阴影；
 * - 收敛为 36×20、rounded-md(6px) 轨道，悬停/聚焦沿用项目外环规范；
 * - 保留拖拽、键盘激活、prefers-reduced-motion 直接跳转。
 */

export interface SwitchProps {
  checked?: boolean;
  defaultChecked?: boolean;
  onChange?: (checked: boolean) => void;
  label?: string;
  disabled?: boolean;
  width?: number;
  height?: number;
  radius?: number;
  speed?: number;
  stretch?: number;
  ariaLabel?: string;
  className?: string;
  id?: string;
}

interface Grip {
  id: number;
  grab: number;
  moved: boolean;
  startX: number;
  onAtPress: boolean;
  slop: number;
}

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

const FLOW_SPRING = { stiffness: 320, damping: 40, mass: 0.6 };
const SWELL_SPRING = { stiffness: 520, damping: 34, mass: 0.6 };
const MAX_STRETCH = 0.4;
const STRETCH_SPEED = 600;
const TAP_SLOP = { fine: 4, coarse: 8 };

export function Switch({
  checked,
  defaultChecked = false,
  onChange,
  label = "",
  disabled = false,
  width = 36,
  height = 20,
  radius = 6,
  speed = 55,
  stretch = 24,
  ariaLabel,
  className,
  id,
}: SwitchProps) {
  const reduce = useReducedMotion();
  const inset = Math.max(3, Math.round(height * 0.15));
  const thumb = height - inset * 2;
  const min = inset;
  const max = width - inset - thumb;
  const mid = (min + max) / 2;
  const trackRadius = Math.min(radius, height / 2);
  const thumbRadius = Math.max(2, trackRadius - 1);

  const isControlled = checked !== undefined;
  const [inner, setInner] = useState(defaultChecked);
  const on = isControlled ? checked : inner;
  const [dragging, setDragging] = useState(false);
  const trackRef = useRef<HTMLSpanElement>(null);
  const grip = useRef<Grip | null>(null);
  const onRef = useRef(on);
  onRef.current = on;
  const skipClick = useRef(false);
  const autoId = useId();
  const buttonId = id ?? autoId;

  const x = useMotionValue(on ? max : min);
  const flow = useSpring(useVelocity(x), FLOW_SPRING);
  const swell = useSpring(1, SWELL_SPRING);
  const gain = reduce ? 0 : clamp(stretch, 0, 100) / 100;
  const stretchOf = (v: number) => 1 + Math.min(MAX_STRETCH, Math.abs(v) / STRETCH_SPEED) * gain;
  const scaleX = useTransform([flow, swell], ([v, h]: number[]) => stretchOf(v) * h);
  const scaleY = useTransform([flow, swell], ([v, h]: number[]) => h / stretchOf(v));

  const commit = (next: boolean) => {
    if (next === onRef.current) return;
    onRef.current = next;
    if (!isControlled) setInner(next);
    onChange?.(next);
  };

  useEffect(() => {
    if (dragging) return undefined;
    const target = on ? max : min;
    if (reduce) {
      x.jump(target);
      return undefined;
    }
    const controls = animate(x, target, {
      type: "spring",
      stiffness: 320 - (50 - clamp(speed, 0, 100)) * 3.2,
      damping: 29,
      mass: 0.9,
      restDelta: 0.001,
      restSpeed: 0.01,
    });
    return () => controls.stop();
  }, [on, dragging, min, max, speed, reduce, x]);

  useEffect(() => {
    if (reduce) swell.set(1);
  }, [reduce, swell]);

  const localX = (clientX: number) => {
    const el = trackRef.current;
    if (!el) return 0;
    const rect = el.getBoundingClientRect();
    const scale = rect.width / (el.offsetWidth || rect.width) || 1;
    return (clientX - rect.left) / scale;
  };

  const down = (e: PointerEvent<HTMLButtonElement>) => {
    if (disabled || grip.current || e.button !== 0) return;
    grip.current = {
      id: e.pointerId,
      grab: localX(e.clientX) - x.get(),
      moved: false,
      startX: e.clientX,
      onAtPress: onRef.current,
      slop: e.pointerType === "touch" ? TAP_SLOP.coarse : TAP_SLOP.fine,
    };
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // 某些环境不支持 pointer capture，忽略即可。
    }
    if (!reduce) swell.set(1.06);
    setDragging(true);
  };

  const move = (e: PointerEvent<HTMLButtonElement>) => {
    const g = grip.current;
    if (!g || g.id !== e.pointerId) return;
    const lx = localX(e.clientX);
    if (!g.moved && Math.abs(e.clientX - g.startX) > g.slop) g.moved = true;
    if (!g.moved) return;
    const nx = clamp(lx - g.grab, min, max);
    x.set(nx);
    commit(nx > mid);
  };

  const up = (e: { pointerId: number; currentTarget: HTMLButtonElement }, cancelled: boolean) => {
    const g = grip.current;
    if (!g || g.id !== e.pointerId) return;
    grip.current = null;
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // 同上。
    }
    if (cancelled) commit(g.onAtPress);
    else if (!g.moved) commit(!onRef.current);
    skipClick.current = true;
    window.setTimeout(() => {
      skipClick.current = false;
    }, 0);
    swell.set(!reduce && trackRef.current?.matches(":hover") ? 1.03 : 1);
    setDragging(false);
  };

  const click = () => {
    if (skipClick.current) {
      skipClick.current = false;
      return;
    }
    if (!disabled) commit(!onRef.current);
  };

  return (
    <span className={cn("inline-flex items-center gap-2", className)}>
      <button
        id={buttonId}
        type="button"
        role="switch"
        aria-checked={on}
        aria-label={ariaLabel ?? (label ? undefined : "切换")}
        disabled={disabled}
        className="group relative inline-flex h-10 w-11 shrink-0 cursor-pointer touch-pan-y items-center justify-center rounded-md border-0 bg-transparent p-0 outline-none select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-canvas disabled:cursor-not-allowed disabled:opacity-50 data-[held]:cursor-grabbing"
        data-on={on ? "" : undefined}
        data-held={dragging ? "" : undefined}
        style={
          {
            "--ss-w": `${width}px`,
            "--ss-h": `${height}px`,
            "--ss-inset": `${inset}px`,
            "--ss-thumb": `${thumb}px`,
            "--ss-thumb-r": `${thumbRadius}px`,
          } as CSSProperties
        }
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={(e) => up(e, false)}
        onPointerCancel={(e) => up(e, true)}
        onLostPointerCapture={(e) => up(e, true)}
        onPointerEnter={(e: PointerEvent<HTMLButtonElement>) => {
          if (e.pointerType === "mouse" && !disabled && !reduce) swell.set(1.03);
        }}
        onPointerLeave={() => swell.set(1)}
        onKeyDown={(e: KeyboardEvent<HTMLButtonElement>) => {
          if (e.key === "Escape" && grip.current) {
            up({ pointerId: grip.current.id, currentTarget: e.currentTarget }, true);
          }
        }}
        onClick={click}
      >
        <span
          ref={trackRef}
          aria-hidden="true"
          className={cn(
            "relative block h-[var(--ss-h)] w-[var(--ss-w)] rounded-md border transition-colors duration-180 ease-out",
            on ? "border-primary bg-primary" : "border-line-strong bg-subtle",
          )}
        >
          <motion.span
            className="absolute left-0 top-[var(--ss-inset)] block h-[var(--ss-thumb)] w-[var(--ss-thumb)] border border-line-strong bg-surface"
            style={{
              x,
              scaleX,
              scaleY,
              borderRadius: "var(--ss-thumb-r)",
            }}
          />
        </span>
      </button>
      {label ? (
        <label
          htmlFor={buttonId}
          className="cursor-pointer select-none whitespace-nowrap text-12 text-ink-muted"
        >
          {label}
        </label>
      ) : null}
    </span>
  );
}
