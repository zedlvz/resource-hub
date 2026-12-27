export type SpatialMode = "HERO" | "GALLERY" | "FOCUS";
export type FocusVisualMode = "A" | "B";

export type SpatialCardItem = {
  id: string;
  name: string;
  tagline: string;
  categorySlug: string;
  categoryName: string;
  href: string;
  logoUrl?: string | null;
  coverUrl?: string | null;
  accent?: string;
};

export type SpatialFocusItem = {
  id: string;
  name: string;
  tagline: string;
  categorySlug: string;
  categoryName: string;
  visualMode: FocusVisualMode;
  index: number;
  total: number;
  /** 同分类兄弟资源 id 顺序（软导航连点用，加载兜底切换器据此推算上/下一条） */
  siblingIds?: string[];
};

export type CardScreenRect = {
  id: string;
  slot: number;
  x: number;
  y: number;
  width: number;
  height: number;
  opacity: number;
  z: number;
  active: boolean;
};

export type SpatialState = {
  mode: SpatialMode;
  cards: SpatialCardItem[];
  focus: SpatialFocusItem | null;
  activeCardId: string | null;
  view2d: boolean;
  drawerOpen: boolean;
  reducedMotion: boolean;
  paused: boolean;
};

export function hashString(value: string): number {
  let h = 2166136261;
  for (let i = 0; i < value.length; i += 1) {
    h ^= value.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function focusModeForId(id: string): FocusVisualMode {
  return hashString(id) % 2 === 0 ? "A" : "B";
}
