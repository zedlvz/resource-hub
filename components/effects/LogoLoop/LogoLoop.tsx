/* eslint-disable @next/next/no-img-element -- third-party LogoLoop snapshot renders plain img */
/* React Bits (https://reactbits.dev) - MIT License (see LICENSE-react-bits.md). ts-tailwind variant. */
"use client";

import React, { memo, useEffect, useMemo, useRef, useState } from "react";
import { createEngine } from "./logo-loop-engine";
import type { LogoItem, LogoLoopProps, LoopConfig, LoopLayout } from "./logo-loop-types";
import { clamp, cx, fadeMask, toCssLength, useIsomorphicLayoutEffect } from "./logo-loop-math";

export type { LogoItem, LogoLoopProps } from "./logo-loop-types";

export const LogoLoop = memo<LogoLoopProps>(
  ({
    logos,
    speed = 120,
    direction = "left",
    width = "100%",
    logoHeight = 28,
    gap = 32,
    pauseOnHover,
    hoverSpeed,
    fadeOut = true,
    fadeOutWidth = 0.12,
    scaleOnHover = false,
    layout = "line",
    bend = 0.5,
    focus = 0,
    magnify = 0,
    tiltX = 0,
    tiltY = 0,
    step = false,
    muted = 0,
    labels = "none",
    draggable = true,
    scrollBoost = 0,
    intro = true,
    renderItem,
    ariaLabel = "Partner logos",
    className,
    style,
  }) => {
    const rootRef = useRef<HTMLDivElement>(null);
    const trackRef = useRef<HTMLDivElement>(null);
    const engineRef = useRef<ReturnType<typeof createEngine> | null>(null);
    const [{ copies, primary }, setLayout] = useState<LoopLayout>({ copies: 3, primary: 1 });
    const [introPending] = useState(intro);

    const vertical = direction === "up" || direction === "down";
    const config = useRef<LoopConfig>({} as LoopConfig);
    config.current = {
      speed,
      dirSign: (vertical ? direction === "up" : direction !== "right") ? 1 : -1,
      hoverValue: hoverSpeed !== undefined ? hoverSpeed : pauseOnHover === false ? undefined : 0,
      vertical,
      layout,
      bend,
      focus,
      magnify,
      tiltX,
      tiltY,
      step,
      draggable,
      scrollBoost,
      intro,
      scaleOnHover,
      labels,
      links: logos.some((item) => item.href),
    };

    useIsomorphicLayoutEffect(() => {
      const engine = createEngine(
        rootRef.current as HTMLDivElement,
        trackRef.current as HTMLDivElement,
        config,
        setLayout,
      );
      engineRef.current = engine;
      return () => {
        engine.destroy();
        engineRef.current = null;
      };
    }, []);

    useIsomorphicLayoutEffect(() => {
      engineRef.current?.refresh();
    }, [
      copies,
      primary,
      logos,
      vertical,
      logoHeight,
      gap,
      labels,
      layout,
      bend,
      focus,
      magnify,
      tiltX,
      tiltY,
      scaleOnHover,
    ]);

    useEffect(() => {
      engineRef.current?.wake();
    });

    const amount = clamp(muted, 0, 1);
    const isMuted = amount > 0;

    const lists = useMemo(() => {
      const itemClass = cx(
        "group/item relative flex-none text-[length:var(--logoloop-logoHeight)] leading-none group-data-[intro]/loop:opacity-0",
        vertical ? "mb-[var(--logoloop-gap)]" : "mr-[var(--logoloop-gap)]",
      );
      const contentClass = (item: LogoItem) =>
        cx(
          "inline-flex items-center rounded text-inherit no-underline transition-[opacity,filter,color] duration-[350ms] ease-[ease] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-current motion-reduce:transition-none",
          labels === "below"
            ? "flex-col gap-[calc(var(--logoloop-logoHeight)*0.22)]"
            : "gap-[calc(var(--logoloop-logoHeight)*0.3)]",
          isMuted &&
            "[filter:grayscale(var(--logoloop-gray))] opacity-[var(--logoloop-dim)] group-hover/item:[filter:none] group-hover/item:opacity-100 group-focus-within/item:[filter:none] group-focus-within/item:opacity-100 group-data-[active]/item:[filter:none] group-data-[active]/item:opacity-100",
          item.hoverColor &&
            "group-hover/item:text-[var(--logoloop-item-color)] group-focus-within/item:text-[var(--logoloop-item-color)] group-data-[active]/item:text-[var(--logoloop-item-color)]",
          !isMuted && !item.hoverColor && !!item.href && "hover:opacity-80",
        );
      const zoomClass = cx(
        "transition-transform duration-300 ease-[cubic-bezier(0.4,0,0.2,1)] motion-reduce:transition-none",
        scaleOnHover && "group-hover/item:scale-120",
      );
      const labelClass =
        labels === "below"
          ? "whitespace-nowrap text-[length:max(11px,calc(var(--logoloop-logoHeight)*0.26))] font-medium leading-[1.2] opacity-[0.72]"
          : "whitespace-nowrap text-[length:max(12px,calc(var(--logoloop-logoHeight)*0.5))] font-semibold leading-[1.2] tracking-[-0.01em]";
      const tipClass = cx(
        "pointer-events-none absolute whitespace-nowrap text-[length:max(11px,calc(var(--logoloop-logoHeight)*0.26))] font-medium leading-[1.2] opacity-0 transition-[opacity,translate] duration-[250ms] ease-[ease] motion-reduce:transition-none group-hover/item:opacity-80 group-focus-within/item:opacity-80 group-data-[active]/item:opacity-80",
        vertical
          ? "left-full top-1/2 ml-[calc(var(--logoloop-logoHeight)*0.25)] [translate:4px_-50%] group-hover/item:[translate:0_-50%] group-focus-within/item:[translate:0_-50%] group-data-[active]/item:[translate:0_-50%]"
          : "left-1/2 top-full mt-[calc(var(--logoloop-logoHeight)*0.2)] [translate:-50%_4px] group-hover/item:[translate:-50%_0] group-focus-within/item:[translate:-50%_0] group-data-[active]/item:[translate:-50%_0]",
      );
      return Array.from({ length: copies }, (_, copyIndex) => {
        const isPrimary = copyIndex === primary;
        return (
          <ul
            className={cx("m-0 flex list-none items-center p-0", vertical && "flex-col")}
            key={copyIndex}
            role="list"
            aria-hidden={isPrimary ? undefined : true}
          >
            {logos.map((item, itemIndex) => {
              const key = `${copyIndex}-${itemIndex}`;
              const isNode = "node" in item;
              const visual = renderItem ? (
                renderItem(item, key)
              ) : isNode ? (
                <span
                  className={cx("inline-flex items-center", zoomClass)}
                  aria-hidden={!!item.href && !item.ariaLabel}
                >
                  {item.node}
                </span>
              ) : (
                <img
                  className={cx(
                    "pointer-events-none block h-[var(--logoloop-logoHeight)] w-auto object-contain [-webkit-user-drag:none] [image-rendering:-webkit-optimize-contrast]",
                    zoomClass,
                  )}
                  src={item.src}
                  srcSet={item.srcSet}
                  sizes={item.sizes}
                  width={item.width}
                  height={item.height}
                  alt={item.alt ?? ""}
                  title={item.title}
                  loading="lazy"
                  decoding="async"
                  draggable={false}
                />
              );
              const text =
                (labels === "inline" || labels === "below") && item.title ? item.title : null;
              const inner = (
                <>
                  {visual}
                  {text && (
                    <span className={labelClass} aria-hidden={!isNode && !!item.alt}>
                      {text}
                    </span>
                  )}
                </>
              );
              const name = isNode ? (item.ariaLabel ?? item.title) : (item.alt ?? item.title);
              return (
                <li
                  className={itemClass}
                  key={key}
                  role="listitem"
                  data-color={item.hoverColor ? "" : undefined}
                  style={
                    item.hoverColor
                      ? ({ "--logoloop-item-color": item.hoverColor } as React.CSSProperties)
                      : undefined
                  }
                >
                  {item.href ? (
                    <a
                      className={contentClass(item)}
                      href={item.href}
                      aria-label={name || "logo link"}
                      target={item.href.startsWith("http") ? "_blank" : undefined}
                      rel={item.href.startsWith("http") ? "noreferrer noopener" : undefined}
                      draggable={false}
                      tabIndex={isPrimary ? undefined : -1}
                    >
                      {inner}
                    </a>
                  ) : (
                    <div className={contentClass(item)}>{inner}</div>
                  )}
                  {labels === "hover" && item.title && (
                    <span className={tipClass} aria-hidden="true">
                      {item.title}
                    </span>
                  )}
                </li>
              );
            })}
          </ul>
        );
      });
    }, [copies, primary, logos, renderItem, labels, vertical, scaleOnHover, isMuted]);

    const mask = fadeOut ? fadeMask(fadeOutWidth, vertical) : undefined;

    const containerStyle = {
      width: vertical
        ? toCssLength(width) === "100%"
          ? undefined
          : toCssLength(width)
        : (toCssLength(width) ?? "100%"),
      "--logoloop-gap": `${gap}px`,
      "--logoloop-logoHeight": `${logoHeight}px`,
      ...(amount > 0 && {
        "--logoloop-gray": Math.min(1, amount * 2).toFixed(3),
        "--logoloop-dim": (1 - amount * 0.6).toFixed(3),
      }),
      ...(mask && { WebkitMaskImage: mask, maskImage: mask }),
      ...style,
    } as React.CSSProperties;

    const rootClassName = cx(
      "group/loop relative overflow-hidden [-webkit-tap-highlight-color:transparent]",
      vertical ? "inline-block h-full px-[var(--logoloop-pad)]" : "py-[var(--logoloop-pad)]",
      draggable &&
        "cursor-grab data-[dragging]:cursor-grabbing [&[data-dragging]_*]:cursor-grabbing",
      draggable &&
        (vertical ? "[touch-action:pan-x_pinch-zoom]" : "[touch-action:pan-y_pinch-zoom]"),
      className,
    );

    return (
      <div
        ref={rootRef}
        className={rootClassName}
        style={containerStyle}
        role="region"
        aria-label={ariaLabel}
        data-intro={introPending ? "" : undefined}
        data-draggable={draggable ? "" : undefined}
        data-muted={amount > 0 ? "" : undefined}
        data-labels={labels !== "none" ? labels : undefined}
      >
        <div
          className={cx(
            "relative z-0 flex select-none will-change-transform [-webkit-user-select:none]",
            vertical ? "h-max w-full flex-col" : "w-max",
          )}
          ref={trackRef}
        >
          {lists}
        </div>
      </div>
    );
  },
);

LogoLoop.displayName = "LogoLoop";

export default LogoLoop;
