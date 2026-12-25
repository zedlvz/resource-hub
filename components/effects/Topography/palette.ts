/**
 * 首页深红主题三层配色（与 app/globals.css 的 --dusk-* 令牌、Topography 着色器一致）。
 * - base：底色
 * - mid：中间调（受光较低的地形等高线）
 * - highlight：克制高光（脊线、主等高线、受光高点）
 */
export const DUSK_TOPOGRAPHY = {
  base: "#130607",
  mid: "#9a2528",
  highlight: "#e0343a",
} as const;
