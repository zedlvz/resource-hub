"use client";

import * as React from "react";
import { useEffect, useRef } from "react";

type ProbeItem = {
  label: string;
  hovered: boolean;
  intensity: number;
  activePixels: number;
  rafRunning: boolean;
  canvasRect: {
    x: number;
    y: number;
    width: number;
    height: number;
    left: number;
    top: number;
    right: number;
    bottom: number;
  };
  buttonRect: {
    x: number;
    y: number;
    width: number;
    height: number;
    left: number;
    top: number;
    right: number;
    bottom: number;
  };
  zIndexBelowText: boolean;
};

type Controller = {
  probe: () => ProbeItem;
  dispose: () => void;
};

const controllers = new Set<Controller>();
let hookInstalled = false;

function ensureProbeHook() {
  if (hookInstalled || typeof window === "undefined") return;
  hookInstalled = true;
  (window as unknown as { __buttonLightProbe: () => ProbeItem[] }).__buttonLightProbe = () =>
    Array.from(controllers).map((c) => c.probe());
}

function rectPlain(r: DOMRect) {
  return {
    x: r.x,
    y: r.y,
    width: r.width,
    height: r.height,
    left: r.left,
    top: r.top,
    right: r.right,
    bottom: r.bottom,
  };
}

function parseRgb(bg: string): { r: number; g: number; b: number; a: number } | null {
  const m = bg.match(/rgba?\(([^)]+)\)/);
  if (!m) return null;
  const parts = m[1]
    .split(/[,/\s]+/)
    .filter(Boolean)
    .map(Number);
  if (parts.length < 3 || parts.some(Number.isNaN)) return null;
  return { r: parts[0], g: parts[1], b: parts[2], a: parts.length >= 4 ? parts[3] : 1 };
}

function isLightSurface(el: HTMLElement): boolean {
  let node: HTMLElement | null = el;
  for (let i = 0; i < 4 && node; i += 1) {
    const bg = parseRgb(getComputedStyle(node).backgroundColor);
    if (bg && bg.a > 0.35) {
      const lum = (0.2126 * bg.r + 0.7152 * bg.g + 0.0722 * bg.b) / 255;
      return lum > 0.62;
    }
    node = node.parentElement;
  }
  return false;
}

/** 纯文字/图标混合文本提取：仅含 SVG/无字符串子节点时视为纯图标按钮 */
const SAMPLES = 96;

/**
 * 按钮内部路径流光画布：挂在按钮内部最底层（文字 span z-10 之下），pointer-events:none。
 * 悬停时沿按钮内下沿 ~67% 高度的平滑波浪路径跑 2 段亮头长尾脉冲；未悬停 0 RAF 且画布清空。
 */
export function ButtonPathLight() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const host = canvas?.parentElement;
    if (!canvas || !host) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    ensureProbeHook();

    let rafId = 0;
    let running = false;
    let hovered = false;
    let pressed = false;
    let intensity = 0;
    let lastNow = performance.now();
    let elapsed = 0;
    let phaseA = -0.35;
    let phaseB = -0.95;
    let w = 1;
    let h = 1;
    let dpr = 1;
    let lightBg = false;
    let touchBurst = false;

    const reducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const resize = () => {
      const r = host.getBoundingClientRect();
      if (r.width < 2 || r.height < 2) return;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      const nw = Math.max(1, Math.round(r.width * dpr));
      const nh = Math.max(1, Math.round(r.height * dpr));
      if (canvas.width !== nw || canvas.height !== nh) {
        canvas.width = nw;
        canvas.height = nh;
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      w = r.width;
      h = r.height;
    };

    const pathPoint = (t: number): [number, number] => {
      const x = (-0.14 + t * 1.28) * w;
      const y = h * 0.67 + Math.sin(t * 6.8 - elapsed * 0.9) * 2.3 + Math.sin(t * 12.4 + 1.3) * 1.1;
      return [x, y];
    };

    const drawPulse = (headT: number, alphaScale: number) => {
      const tailSpan = 0.34;
      const startT = headT - tailSpan;
      if (startT > 1.05 || headT < -0.08) return;
      const i0 = Math.max(0, Math.floor((startT / 1.14) * SAMPLES));
      const i1 = Math.min(SAMPLES, Math.ceil((Math.min(1.14, headT) / 1.14) * SAMPLES));
      if (i1 <= i0 + 1) return;
      const p0 = pathPoint(startT);
      const p1 = pathPoint(headT);
      const grad = ctx.createLinearGradient(p0[0], p0[1], p1[0], p1[1]);
      const a = Math.max(0, Math.min(1, intensity * alphaScale));
      if (a <= 0.004) return;
      if (lightBg) {
        grad.addColorStop(0, "rgba(79,107,255,0)");
        grad.addColorStop(0.45, `rgba(139,92,246,${(a * 0.75).toFixed(3)})`);
        grad.addColorStop(0.82, `rgba(79,107,255,${a.toFixed(3)})`);
        grad.addColorStop(1, `rgba(34,211,238,${a.toFixed(3)})`);
      } else {
        grad.addColorStop(0, "rgba(34,211,238,0)");
        grad.addColorStop(0.45, `rgba(139,92,246,${(a * 0.8).toFixed(3)})`);
        grad.addColorStop(0.85, `rgba(103,232,249,${a.toFixed(3)})`);
        grad.addColorStop(1, `rgba(224,242,254,${Math.min(1, a * 1.05).toFixed(3)})`);
      }

      const passes: [number, number][] = lightBg
        ? [
            [9, 0.24],
            [3.4, 0.5],
            [1.3, 1],
          ]
        : [
            [10, 0.2],
            [3.5, 0.42],
            [1.2, 1],
          ];
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      for (const [width, alphaK] of passes) {
        ctx.save();
        ctx.globalAlpha = alphaK;
        ctx.strokeStyle = grad;
        ctx.lineWidth = width;
        ctx.beginPath();
        for (let i = i0; i <= i1; i += 1) {
          const t = Math.min(1.14, Math.max(0, (i / SAMPLES) * 1.14));
          const [px, py] = pathPoint(t);
          if (i === i0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();
        ctx.restore();
      }
    };

    const frame = (now: number) => {
      const dtReal = Math.max(0.001, (now - lastNow) / 1000);
      const dt = Math.min(0.05, dtReal);
      lastNow = now;
      elapsed += dt;
      const dtFade = Math.min(0.5, dtReal);
      if (hovered) {
        intensity = Math.min(1, intensity + dtFade / 0.4);
      } else {
        intensity = Math.max(0, intensity - dtFade / (touchBurst ? 0.16 : 0.4));
      }

      ctx.clearRect(0, 0, w, h);
      if (intensity > 0.002) {
        const speed = touchBurst ? 2.2 : 1.3;
        phaseA += dt * speed * 0.72;
        phaseB += dt * speed * 0.72;
        if (hovered && phaseA > 1.45) phaseA -= 1.8;
        if (hovered && phaseB > 1.45) phaseB -= 1.8;
        if (!hovered) {
          // 移出后不再循环发新脉冲，现有脉冲继续向前滑出边界
          phaseA = Math.min(1.5, phaseA);
          phaseB = Math.min(1.5, phaseB);
        }
        const bright = pressed ? 1.2 : 1;
        drawPulse(phaseA, Math.min(1, bright));
        if (!touchBurst) drawPulse(phaseB, Math.min(1, bright) * 0.85);
      }

      const finished = !hovered && intensity <= 0.002 && (!hovered || phaseA > 1.4);
      if (finished) {
        intensity = 0;
        ctx.clearRect(0, 0, w, h);
        running = false;
        rafId = 0;
        return;
      }
      rafId = requestAnimationFrame(frame);
    };

    const start = () => {
      if (running) return;
      running = true;
      lastNow = performance.now();
      rafId = requestAnimationFrame(frame);
    };

    const onEnter = (e: PointerEvent) => {
      if (reducedMotion()) return;
      if (e.pointerType === "touch" || window.matchMedia("(pointer: coarse)").matches) return;
      if (!(host.innerText || "").trim()) return;
      resize();
      lightBg = isLightSurface(host);
      hovered = true;
      touchBurst = false;
      elapsed = 0;
      if (phaseA < -0.2 || phaseA > 1.2) phaseA = -0.04;
      if (phaseB < -0.8 || phaseB > 1.2) phaseB = -0.58;
      start();
    };

    const onLeave = () => {
      hovered = false;
      pressed = false;
    };

    const onDown = (e: PointerEvent) => {
      pressed = true;
      if (e.pointerType === "touch" || window.matchMedia("(pointer: coarse)").matches) {
        if (reducedMotion() || !(host.innerText || "").trim()) return;
        resize();
        lightBg = isLightSurface(host);
        touchBurst = true;
        hovered = false;
        intensity = 0.85;
        phaseA = 0.5;
        start();
        window.setTimeout(() => {
          touchBurst = false;
        }, 250);
      }
    };

    const onUp = () => {
      pressed = false;
    };

    const ro = new ResizeObserver(() => resize());
    ro.observe(host);
    host.addEventListener("pointerenter", onEnter);
    host.addEventListener("pointerleave", onLeave);
    host.addEventListener("pointerdown", onDown);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);

    const ctrl: Controller = {
      probe: () => {
        const r = canvas.getBoundingClientRect();
        const br = host.getBoundingClientRect();
        let activePixels = 0;
        if (canvas.width > 0 && canvas.height > 0 && intensity > 0.001) {
          const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
          for (let i = 3; i < data.length; i += 4) {
            if (data[i] > 12) activePixels += 1;
          }
        }
        const textEl = host.querySelector<HTMLElement>("[data-button-light-text]");
        const canvasZ = Number.parseInt(getComputedStyle(canvas).zIndex || "1", 10);
        const textZ = textEl ? Number.parseInt(getComputedStyle(textEl).zIndex || "10", 10) : 10;
        return {
          label: (host.innerText || host.getAttribute("aria-label") || "")
            .trim()
            .replace(/\s+/g, " ")
            .slice(0, 40),
          hovered,
          intensity: +intensity.toFixed(4),
          activePixels,
          rafRunning: running,
          canvasRect: rectPlain(r),
          buttonRect: rectPlain(br),
          zIndexBelowText: getComputedStyle(canvas).pointerEvents === "none" && canvasZ < textZ,
        };
      },
      dispose: () => {
        cancelAnimationFrame(rafId);
        ro.disconnect();
        host.removeEventListener("pointerenter", onEnter);
        host.removeEventListener("pointerleave", onLeave);
        host.removeEventListener("pointerdown", onDown);
        window.removeEventListener("pointerup", onUp);
        window.removeEventListener("pointercancel", onUp);
        controllers.delete(ctrl);
      },
    };
    controllers.add(ctrl);
    return () => ctrl.dispose();
  }, []);

  return (
    <canvas
      ref={canvasRef}
      data-button-light-canvas=""
      aria-hidden="true"
      style={{
        position: "absolute",
        inset: 0,
        width: "100%",
        height: "100%",
        pointerEvents: "none",
        borderRadius: "inherit",
        zIndex: 1,
      }}
    />
  );
}
