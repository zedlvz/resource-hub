/**
 * 常见开源工具的本地官方 Logo 与真实产品界面封面。
 * 素材均下载自官方站点 / 官方 GitHub 仓库并压缩存于 public/media/products，不走外链图床。
 */
type ProductMediaEntry = {
  pattern: RegExp;
  logo?: string;
  cover: string;
};

const PRODUCT_MEDIA: ProductMediaEntry[] = [
  {
    pattern: /open[- ]?webui/i,
    logo: "/media/products/open-webui-logo.png",
    cover: "/media/products/open-webui-cover.webp",
  },
  {
    pattern: /ollama/i,
    logo: "/media/products/ollama-logo.png",
    cover: "/media/products/ollama-cover.webp",
  },
  {
    pattern: /rustdesk/i,
    logo: "/media/products/rustdesk-logo.png",
    cover: "/media/products/rustdesk-cover.webp",
  },
  {
    pattern: /immich/i,
    logo: "/media/products/immich-logo.png",
    cover: "/media/products/immich-cover.webp",
  },
  {
    pattern: /uptime[- .]?kuma/i,
    logo: "/media/products/uptime-kuma-logo.png",
    cover: "/media/products/uptime-kuma-cover.webp",
  },
  {
    pattern: /joplin/i,
    logo: "/media/products/joplin-logo.png",
    cover: "/media/products/joplin-cover.webp",
  },
  {
    pattern: /comfy[- ]?ui|comfy\.org/i,
    logo: "/media/products/comfyui-logo.png",
    cover: "/media/products/comfyui-cover.webp",
  },
  {
    pattern: /ripgrep/i,
    cover: "/media/products/ripgrep-cover.webp",
  },
];

type MatchInput = {
  name: string;
  githubUrl?: string | null;
  officialUrl?: string | null;
};

function findProductMedia(input: MatchInput): ProductMediaEntry | undefined {
  const haystack = `${input.name} ${input.githubUrl ?? ""} ${input.officialUrl ?? ""}`;
  return PRODUCT_MEDIA.find((entry) => entry.pattern.test(haystack));
}

export function getProductLogoUrl(input: MatchInput): string | null {
  return findProductMedia(input)?.logo ?? null;
}

export function getProductCoverUrl(
  input: MatchInput & { coverUrl?: string | null },
): string | null {
  return findProductMedia(input)?.cover || input.coverUrl || null;
}
