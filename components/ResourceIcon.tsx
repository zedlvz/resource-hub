"use client";

import { useState } from "react";

import { cn } from "@/lib/utils";

/** External icon with letter fallback when the third-party image fails to load. */
export function ResourceIcon({
  name,
  iconUrl,
  className,
}: {
  name: string;
  iconUrl: string | null;
  className?: string;
}) {
  const [failed, setFailed] = useState(false);

  if (iconUrl && !failed) {
    return (
      // Icons are submitter-provided external URLs; never fetched server-side.
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={iconUrl}
        alt=""
        width={36}
        height={36}
        loading="lazy"
        onError={() => setFailed(true)}
        className={cn(
          "size-9 shrink-0 rounded-sm border border-line bg-subtle object-contain",
          className,
        )}
      />
    );
  }

  return (
    <span
      aria-hidden="true"
      className={cn(
        "flex size-9 shrink-0 items-center justify-center rounded-sm bg-primary-tint text-sm font-semibold text-primary-hover",
        className,
      )}
    >
      {name.slice(0, 1).toUpperCase()}
    </span>
  );
}
