"use client";

import Link from "next/link";
import type { ReactNode } from "react";

import ClickSpark from "@/components/effects/ClickSpark/ClickSpark";
import GlareHover from "@/components/effects/GlareHover/GlareHover";
import Magnet from "@/components/effects/Magnet/Magnet";
import StarBorder from "@/components/effects/StarBorder/StarBorder";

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
    <StarBorder
      as={Link}
      href={href}
      color="#e0343a"
      trailColor="#e0343a"
      backgroundColor="#130607"
      textColor="#f7ecec"
      borderColor="rgba(224, 52, 58, 0.45)"
      theme="dark"
      thickness={1.2}
      radius={6}
      glow={0}
      sparkle={false}
      className="hover:border-dusk-accent"
      style={{ padding: "0 16px", height: 40, minHeight: 40, fontSize: 13, fontWeight: 500 }}
    >
      {children}
    </StarBorder>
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
