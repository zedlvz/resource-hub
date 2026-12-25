"use client";

import Link from "next/link";
import type { ReactNode } from "react";

import ClickSpark from "@/components/effects/ClickSpark/ClickSpark";
import GlareHover from "@/components/effects/GlareHover/GlareHover";
import Magnet from "@/components/effects/Magnet/Magnet";

export function ClickSparkWrap({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <ClickSpark
      sparkColor="#e0343a"
      glow={0}
      sparkCount={8}
      sparkRadius={18}
      sparkSize={9}
      duration={360}
      ring
      className={className}
    >
      {children}
    </ClickSpark>
  );
}

export function MagnetWrap({
  children,
  className,
  innerClassName,
  strength = 0.22,
  maxOffset = 6,
}: {
  children: ReactNode;
  className?: string;
  innerClassName?: string;
  strength?: number;
  maxOffset?: number;
}) {
  return (
    <Magnet
      magnetStrength={strength}
      maxOffset={maxOffset}
      wrapperClassName={className}
      innerClassName={innerClassName}
      style={{ display: "inline-block" }}
    >
      {children}
    </Magnet>
  );
}

export function GlareWrap({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <GlareHover
      mode="hover"
      variant="sheen"
      glareColor="#e0343a"
      glareOpacity={0.12}
      transitionDuration={240}
      rimGlint={false}
      width="100%"
      height="100%"
      borderRadius="6px"
      borderColor="transparent"
      background="transparent"
      className={className}
      style={{ display: "block", border: "0", background: "transparent" }}
    >
      {children}
    </GlareHover>
  );
}

export function StarCtaLink({
  href,
  children,
  magnet = false,
}: {
  href: string;
  children: ReactNode;
  magnet?: boolean;
}) {
  const link = (
    <Link
      href={href}
      className="inline-flex h-10 min-h-10 items-center justify-center rounded-md border border-dusk-line-strong bg-dusk-bg px-4 text-13 font-medium text-dusk-ink transition-colors hover:border-dusk-accent hover:text-dusk-accent-ink"
    >
      {children}
    </Link>
  );
  return magnet ? <MagnetWrap>{link}</MagnetWrap> : link;
}

export function PaginationMotion({ children }: { children: ReactNode }) {
  return (
    <MagnetWrap strength={0.14} maxOffset={4} className="w-full">
      <ClickSparkWrap className="w-full">{children}</ClickSparkWrap>
    </MagnetWrap>
  );
}
