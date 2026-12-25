"use client";

import {
  useEffect,
  useMemo,
  useRef,
  type CSSProperties,
  type PointerEvent as ReactPointerEvent,
} from "react";

export interface InfiniteSpiralItem {
  id?: string | number;
  src: string;
  alt?: string;
  href?: string;
  target?: "_blank" | "_self" | "_parent" | "_top";
  label?: string;
}

export interface InfiniteSpiralProps {
  items?: Array<string | InfiniteSpiralItem>;
  speed?: number;
  direction?: "up" | "down";
  animationMode?: "auto" | "drag" | "scroll" | "all";
  radius?: number;
  cardWidth?: number;
  cardHeight?: number;
  verticalSpacing?: number;
  perspective?: number;
  cardsPerTurn?: number;
  rotation?: number;
  cardTilt?: number;
  cardRadius?: number;
  centerScale?: number;
  edgeFade?: number;
  /** 兼容保留参数；为避免逐帧写 filter 触发重栅格化，边缘淡出统一由 opacity 表现。 */
  edgeBlur?: number;
  pauseOnHover?: boolean;
  imageFit?: CSSProperties["objectFit"];
  grayscale?: number;
  /** 更新帧率上限（0 = 跟随 rAF）；低速旋转场景用于降低合成器与主线程开销。 */
  maxFps?: number;
  className?: string;
}

type NormalizedItem = InfiniteSpiralItem & { alt: string };

const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), max);
const modulo = (value: number, divisor: number) => ((value % divisor) + divisor) % divisor;
const smoothstep = (min: number, max: number, value: number) => {
  const x = clamp((value - min) / (max - min || 1), 0, 1);
  return x * x * (3 - 2 * x);
};

const InfiniteSpiral = ({
  items = [],
  speed = 0.55,
  direction = "up",
  animationMode = "auto",
  radius = 170,
  cardWidth = 100,
  cardHeight = 100,
  verticalSpacing = 60,
  perspective = 1000,
  cardsPerTurn = 7,
  rotation = 0,
  cardTilt = 0,
  cardRadius = 10,
  centerScale = 1.2,
  edgeFade = 0.3,
  pauseOnHover = true,
  imageFit = "cover",
  grayscale = 0,
  maxFps = 0,
  className = "",
}: InfiniteSpiralProps) => {
  const rootRef = useRef<HTMLDivElement>(null);
  const cardRefs = useRef<Array<HTMLAnchorElement | HTMLDivElement | null>>([]);
  const progressRef = useRef(0);
  const targetProgressRef = useRef(0);
  const autoSpeedRef = useRef(0);
  const hoveredRef = useRef(false);
  const visibleRef = useRef(true);
  const draggingRef = useRef(false);
  const lastPointerYRef = useRef(0);
  const startPointerYRef = useRef(0);
  const dragMovedRef = useRef(false);
  const capturedRef = useRef(false);
  const wakeRef = useRef<(() => void) | null>(null);

  const normalizedItems = useMemo<NormalizedItem[]>(
    () =>
      items.map((item, index) =>
        typeof item === "string"
          ? { src: item, alt: `资源 ${index + 1}` }
          : { alt: `资源 ${index + 1}`, ...item },
      ),
    [items],
  );

  useEffect(() => {
    const root = rootRef.current;
    if (!root || normalizedItems.length === 0) return;

    let frameId = 0;
    let previousTime = performance.now();
    let lastPaint = 0;
    let bounds = root.getBoundingClientRect();
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const scrollEnabled = animationMode === "scroll" || animationMode === "all";
    const scrollSpeedMultiplier = Math.max(speed, 0) / 0.55;
    let lastScrollY = window.scrollY;
    const resizeObserver = new ResizeObserver(() => {
      bounds = root.getBoundingClientRect();
    });
    resizeObserver.observe(root);
    const intersectionObserver = new IntersectionObserver(([entry]) => {
      visibleRef.current = entry.isIntersecting;
      if (entry.isIntersecting) wakeRef.current?.();
      else {
        cancelAnimationFrame(frameId);
        frameId = 0;
      }
    });
    const handleVisibility = () => {
      if (document.hidden) {
        cancelAnimationFrame(frameId);
        frameId = 0;
      } else {
        wakeRef.current?.();
      }
    };
    document.addEventListener("visibilitychange", handleVisibility);
    intersectionObserver.observe(root);

    const handleScroll = () => {
      const nextScrollY = window.scrollY;
      const scrollDelta = nextScrollY - lastScrollY;
      lastScrollY = nextScrollY;
      if (!scrollEnabled || !visibleRef.current || scrollDelta === 0) return;
      targetProgressRef.current += clamp(
        (scrollDelta * scrollSpeedMultiplier) / Math.max(verticalSpacing * 2, 1),
        -1.5,
        1.5,
      );
      wakeRef.current?.();
    };
    window.addEventListener("scroll", handleScroll, { passive: true });

    const render = (time: number) => {
      frameId = 0;
      if (document.hidden || !visibleRef.current) {
        frameId = 0;
        return;
      }
      if (
        maxFps > 0 &&
        lastPaint > 0 &&
        time - lastPaint < 1000 / maxFps - 1 &&
        !draggingRef.current
      ) {
        frameId = requestAnimationFrame(render);
        return;
      }
      lastPaint = time;
      const delta = Math.min((time - previousTime) / 1000, 0.05);
      previousTime = time;
      const autoEnabled = animationMode === "auto" || animationMode === "all";
      const motionPaused = draggingRef.current || (pauseOnHover && hoveredRef.current);
      const directionMultiplier = direction === "down" ? -1 : 1;
      const desiredAutoSpeed =
        autoEnabled && visibleRef.current && !reducedMotion.matches && !motionPaused
          ? speed * directionMultiplier
          : 0;
      const speedBlend = 1 - Math.exp(-delta * 7);
      autoSpeedRef.current += (desiredAutoSpeed - autoSpeedRef.current) * speedBlend;
      targetProgressRef.current += autoSpeedRef.current * delta;

      const followBlend = 1 - Math.exp(-delta * (draggingRef.current ? 22 : 11));
      progressRef.current += (targetProgressRef.current - progressRef.current) * followBlend;

      const count = normalizedItems.length;
      const half = count / 2;
      const width = Math.max(bounds.width, 1);
      const height = Math.max(bounds.height, 1);
      const fit = Math.min(1, width / (cardWidth * 2.8), height / (cardHeight * 2.35));
      const responsiveRadius = Math.min(radius, Math.max(72, width * 0.3)) * fit;
      const fadeStart = clamp(1 - edgeFade, 0, 0.98);
      const turnSize = Math.max(cardsPerTurn, 1);

      cardRefs.current.forEach((card, index) => {
        if (!card) return;
        const offset = modulo(index - progressRef.current + half, count) - half;
        const edge = Math.min(Math.abs(offset) / Math.max(half, 1), 1);
        const opacity = 1 - smoothstep(fadeStart, 1, edge);
        const focus = 1 - Math.min(Math.abs(offset) / Math.max(turnSize * 0.65, 1), 1);
        const scale = (1 + (centerScale - 1) * focus) * fit;
        const angle = offset * (360 / turnSize) + rotation;
        const angleRadians = (angle * Math.PI) / 180;
        const x = Math.sin(angleRadians) * responsiveRadius;
        const z = Math.cos(angleRadians) * responsiveRadius;
        const depthScale = clamp(perspective / Math.max(perspective - z, 1), 0.72, 1.45);
        const visualScale = scale * depthScale;
        const depth = (z / Math.max(responsiveRadius, 1) + 1) / 2;
        card.style.transform = `translate(-50%, -50%) translate3d(${x}px, ${offset * verticalSpacing * fit}px, 0) rotateZ(${cardTilt}deg) scale(${visualScale})`;
        card.style.opacity = opacity.toFixed(3);
        card.style.zIndex = String(Math.round(depth * 100000) + index);
        card.style.pointerEvents = opacity > 0.25 ? "auto" : "none";
      });
      // 离屏停帧；减弱动效时落位后停帧，交互时再由 wake 唤醒。
      const settled = Math.abs(targetProgressRef.current - progressRef.current) < 0.0005;
      const keepGoing =
        draggingRef.current ||
        (visibleRef.current &&
          (!reducedMotion.matches || !settled || autoSpeedRef.current > 0.0005));
      frameId = keepGoing && !document.hidden ? requestAnimationFrame(render) : 0;
    };

    frameId = requestAnimationFrame(render);
    const onMotionChange = () => wakeRef.current?.();
    reducedMotion.addEventListener("change", onMotionChange);
    wakeRef.current = () => {
      if (frameId) return;
      previousTime = performance.now();
      frameId = requestAnimationFrame(render);
    };
    return () => {
      cancelAnimationFrame(frameId);
      frameId = 0;
      wakeRef.current = null;
      reducedMotion.removeEventListener("change", onMotionChange);
      document.removeEventListener("visibilitychange", handleVisibility);
      resizeObserver.disconnect();
      intersectionObserver.disconnect();
      window.removeEventListener("scroll", handleScroll);
    };
  }, [
    normalizedItems,
    speed,
    direction,
    animationMode,
    radius,
    perspective,
    cardWidth,
    cardHeight,
    verticalSpacing,
    cardsPerTurn,
    rotation,
    cardTilt,
    centerScale,
    edgeFade,
    maxFps,
    pauseOnHover,
  ]);

  const rootStyle = {
    perspective: `${perspective}px`,
    "--spiral-width": `${cardWidth}px`,
    "--spiral-height": `${cardHeight}px`,
    "--spiral-radius": `${cardRadius}px`,
    cursor: animationMode === "drag" || animationMode === "all" ? "grab" : "default",
    touchAction: animationMode === "drag" || animationMode === "all" ? "pan-x" : "auto",
    userSelect: animationMode === "drag" || animationMode === "all" ? "none" : "auto",
  } as CSSProperties;

  const dragEnabled = animationMode === "drag" || animationMode === "all";

  const stopDragging = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!draggingRef.current) return;
    draggingRef.current = false;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
    event.currentTarget.style.cursor = dragEnabled ? "grab" : "default";
    capturedRef.current = false;
  };

  const setCardRef = (index: number) => (node: HTMLAnchorElement | HTMLDivElement | null) => {
    cardRefs.current[index] = node;
  };

  const cardStyle: CSSProperties = {
    width: cardWidth,
    height: cardHeight,
    borderRadius: cardRadius,
  };
  const imageStyle: CSSProperties = {
    width: cardWidth,
    height: cardHeight,
    maxWidth: "none",
    maxHeight: "none",
    objectFit: imageFit,
    filter: grayscale > 0 ? `grayscale(${Math.min(1, Math.max(0, grayscale))})` : undefined,
  };

  const itemClassName =
    "absolute left-1/2 top-1/2 block h-[var(--spiral-height)] w-[var(--spiral-width)] overflow-hidden rounded-[var(--spiral-radius)] border border-line bg-surface [backface-visibility:hidden] [will-change:transform,opacity] motion-reduce:transition-none";

  return (
    <div
      ref={rootRef}
      className={`relative isolate h-full min-h-80 w-full overflow-hidden ${className}`}
      style={rootStyle}
      onMouseEnter={() => {
        hoveredRef.current = true;
      }}
      onMouseLeave={() => {
        hoveredRef.current = false;
      }}
      onPointerDown={(event) => {
        if (!dragEnabled || event.button !== 0) return;
        draggingRef.current = true;
        dragMovedRef.current = false;
        capturedRef.current = false;
        lastPointerYRef.current = event.clientY;
        startPointerYRef.current = event.clientY;
        targetProgressRef.current = progressRef.current;
        wakeRef.current?.();
      }}
      onPointerMove={(event) => {
        if (!draggingRef.current) return;
        const pointerDelta = event.clientY - lastPointerYRef.current;
        lastPointerYRef.current = event.clientY;
        if (!dragMovedRef.current) {
          // 超过阈值才算拖动，并在此时才捕获指针，保证普通点击仍能落到卡片链接上。
          if (Math.abs(event.clientY - startPointerYRef.current) <= 4) return;
          dragMovedRef.current = true;
          capturedRef.current = true;
          try {
            event.currentTarget.setPointerCapture(event.pointerId);
          } catch {}
          event.currentTarget.style.cursor = "grabbing";
        }
        targetProgressRef.current -= pointerDelta / Math.max(verticalSpacing, 1);
        wakeRef.current?.();
      }}
      onPointerUp={stopDragging}
      onPointerCancel={stopDragging}
      onClickCapture={(event) => {
        if (!dragMovedRef.current) return;
        event.preventDefault();
        event.stopPropagation();
        dragMovedRef.current = false;
      }}
    >
      <div
        className="absolute inset-0 [transform-style:preserve-3d]"
        role="list"
        aria-label="精选资源螺旋画廊"
      >
        {normalizedItems.map((item, index) => {
          const content = (
            <>
              <img
                className="absolute inset-0 block h-full w-full select-none object-center"
                src={item.src}
                alt={item.alt}
                loading={index < 6 ? "eager" : "lazy"}
                draggable={false}
                style={imageStyle}
              />
              {item.label ? (
                <span className="absolute inset-x-0 bottom-0 truncate border-t border-line bg-canvas px-2 py-1.5 text-center text-12 font-medium leading-tight text-ink">
                  {item.label}
                </span>
              ) : null}
            </>
          );

          return item.href ? (
            <a
              key={item.id ?? `${item.src}-${index}`}
              ref={setCardRef(index)}
              className={itemClassName}
              style={cardStyle}
              href={item.href}
              target={item.target}
              rel={item.target === "_blank" ? "noreferrer" : undefined}
              role="listitem"
              aria-label={item.label ?? item.alt}
            >
              {content}
            </a>
          ) : (
            <div
              key={item.id ?? `${item.src}-${index}`}
              ref={setCardRef(index)}
              className={itemClassName}
              style={cardStyle}
              role="listitem"
              aria-label={item.label ?? item.alt}
            >
              {content}
            </div>
          );
        })}
      </div>
    </div>
  );
};

export { InfiniteSpiral };
export default InfiniteSpiral;
