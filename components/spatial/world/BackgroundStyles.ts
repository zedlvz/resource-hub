import type { SpatialMode } from "../types";

export const S4_QUIET_BG_STYLE = 12;

export const BG_STYLE_NAMES: Record<number, string> = {
  0: "极光天幕",
  1: "体积星云",
  2: "丝绸流体",
  3: "透视网格",
  4: "日冕柔晕",
  5: "流光弧线",
  6: "深海斜射光束",
  7: "层叠薄雾远山",
  8: "轨道巨环光弧",
  9: "液态镜面地平线",
  10: "冷暖双色柔雾",
  11: "垂落丝绸光幕",
  12: "深灰柔光暗角（S4 专用）",
};

/** S4 光学台在详情首屏强制使用柔和深灰/暖灰暗角底（style 12，无网格无尖刺无横纹），不改写 URL 世界配方 bg 字段 */
export function resolveShaderBgStyle(mode: SpatialMode, motif: number, bg: number): number {
  if (mode === "FOCUS" && ((motif % 18) + 18) % 18 === 3) return S4_QUIET_BG_STYLE;
  return ((bg % 12) + 12) % 12;
}
