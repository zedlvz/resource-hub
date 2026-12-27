import { SpatialDetailQuickNav } from "@/components/spatial/hud/SpatialDetailQuickNav";

/**
 * 详情路由 Suspense 边界：沉浸式空间转场由常驻 WebGL 的六边形波纹与卡片飞行承担，
 * 不弹骨架屏遮挡转场。权限 404 守卫仍在 layout.tsx（Suspense 边界之外）。
 * 仅保留右上极简上/下一条切换器，保证详情间快速连点不丢点击。
 */
export default function ResourceDetailLoading() {
  return <SpatialDetailQuickNav />;
}
