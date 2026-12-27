"use client";

import { useState } from "react";

import { getProductLogoUrl } from "@/lib/product-media";
import { cn } from "@/lib/utils";

/** External icon, falling back to local official product logo, then monogram. */
export function ResourceIcon({
  name,
  iconUrl,
  className,
  loading = "lazy",
}: {
  name: string;
  iconUrl: string | null;
  className?: string;
  loading?: "lazy" | "eager";
}) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const localLogo = getProductLogoUrl({ name });
  const src =
    iconUrl && failedSrc !== iconUrl
      ? iconUrl
      : localLogo && failedSrc !== localLogo
        ? localLogo
        : null;

  if (src) {
    return (
      // External icons are submitter-provided; local product logos are bundled in public/.
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={src}
        alt=""
        width={36}
        height={36}
        loading={loading}
        onError={() => setFailedSrc(src)}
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
