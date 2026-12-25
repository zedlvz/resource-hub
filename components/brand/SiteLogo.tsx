import {
  WORDMARK_PATHS,
  WORDMARK_SCALE,
  WORDMARK_STEP,
  WORDMARK_X,
  WORDMARK_Y,
} from "@/components/brand/wordmarkPaths";

/**
 * 品牌「入册印」横版锁合，用于顶栏（当前公开页为 .theme-dusk 深色底，固定走深底方案）。
 * 字标为转曲路径，fill 继承 currentColor；图形标色值固定，与 public/brand/logo-horizontal-dark.svg 同源。
 */
export function SiteLogo({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 288 64" className={className} aria-hidden="true" focusable="false">
      <rect x="4" y="4" width="56" height="56" rx="3" fill="var(--dusk-surface)" />
      <rect
        x="4"
        y="4"
        width="56"
        height="56"
        rx="3"
        fill="none"
        stroke="var(--dusk-ink)"
        strokeWidth="2"
      />
      <rect x="12" y="12" width="6" height="40" fill="var(--primary)" />
      <rect x="26" y="27" width="34" height="10" fill="var(--dusk-ink)" />
      <rect x="30" y="29" width="6" height="6" rx="1" fill="var(--accent)" />
      <g
        fill="currentColor"
        transform={`translate(${WORDMARK_X} ${WORDMARK_Y}) scale(${WORDMARK_SCALE})`}
      >
        {WORDMARK_PATHS.map((d, index) => (
          <path key={index} transform={`translate(${index * WORDMARK_STEP} 0)`} d={d} />
        ))}
      </g>
    </svg>
  );
}
