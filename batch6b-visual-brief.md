# 批次 6B · 页面视觉打磨开工简报（react-bits 选件版）

> 阶段六第二批：页面视觉与动效打磨。纯前端，不碰后端契约、schema、迁移、守卫与计数逻辑。背景动效为本批必做项。
>
> 工程目录：`C:\Users\LVZ\WorkBuddy\2026-12-24-17-45-27`
> 选件技能：本机 react-bits 快照 `C:\Users\LVZ\.workbuddy\skills\react-bits\`；接入规则以 `rules/integration.md` 为准，配色/时长以 `reference/design-tokens.md` 与项目 `DESIGN.md` 为准。

## 〇、本批已定决策（用户已拍板）

1. **允许安装 `motion`**（`motion/react`，React 19 兼容）；`gsap` / `three` / 其它 heavy 库仍**不装**。
2. **背景用 react-bits 现成免费组件**（WebGL2 / Canvas 点阵粒子），不再手写纯 Canvas 2D；不引 three/R3F/ogl。
3. 只取索引里 `pro:false` 的免费组件；Pro 4 个（AnimatedList、ScrollStack、GlitchText、ParticleText）不可用。
4. 接入前先查重：项目现有 `components/` 仅 `admin/layout/legal/ui`，无 `effects/`，`ui/` 无 loader/switch/status-mark，可新接入。

## 一、选件清单（全部 pro:false，无外部资源）

> 源码根：`vendor/react-bits/src/ts-tailwind/<分类>/<Name>/<Name>.tsx`（相对技能目录）。
> 依赖档：`none` = 仅 React；`motion` = 来自 `motion/react`。本批所选组件均无 `@hugeicons`、无 fonts.googleapis / unsplash / jsdelivr 等外部主机，**无需本地化字体或图片**。

| # | 组件 | 分类 | 依赖档 | 外部资源 | 源码路径（ts-tailwind） | 投放页面 / 区块 | 需改的 props / 素材 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | `DotGrid` | Backgrounds | none | 无 | `Backgrounds/DotGrid/DotGrid.tsx` | 首页 `/` 背景层最底层 | `mouseInteraction=false`、`clickShock=false`（关光标跟随与点击冲击波）；`baseColor` 换 `--border` 灰蓝淡调、`activeColor` 换 `--primary` 淡调；`opacity` 调低、`glow=0`、降速；不动渲染管线，保留 WebGL2 不可用时静默降级 |
| 2 | `Particles` | Backgrounds | none | 无 | `Backgrounds/Particles/Particles.tsx` | **备选**，与 DotGrid 二选一，不叠加 | `moveParticlesOnHover=false`、`hoverEffect` 关闭、`connections=false`；粒子色仅 `--primary` / `--ink-muted` 淡调；`glow=0`、降 `particleCount` 与 `speed`、开 `lightMode` 思路 |
| 3 | `LatticeLoader` | Micro | none | 无 | `Micro/LatticeLoader/LatticeLoader.tsx` | 全局加载 Spinner（替换按钮/页面现有 Loader2 点阵态，按钮 loading 逻辑不变） | `color=--primary`、`doneColor=--success`、`errorColor=--danger`；`glow=false`；收敛 `cellSize/gap`；`label` 用项目文案；无计时展示 |
| 4 | `SquishSwitch` | Micro | motion | 无 | `Micro/SquishSwitch/SquishSwitch.tsx` | 后台 / 后续设置项开关；**本批不强挂业务流程** | 轨道/滑块色换 `--surface` / `--border` / `--primary` 令牌；补 `label` 无障碍名；去掉自带 pill 大圆角，收敛到 `rounded-md(6px)`；保留 `focus-visible` 外环 |
| 5 | `StatusMark` | Micro | motion | 无 | `Micro/StatusMark/StatusMark.tsx` | 资源 / 审核状态标记（待审/通过/驳回/已取消） | 状态色映射 `--success / --warning / --danger`；`size` 收敛；去发光；与现有 `badge/tag` 已覆盖的状态不重复造 |
| 6 | `CountUp` | TextAnimations | motion | 无 | `TextAnimations/CountUp/CountUp.tsx` | 首页统计数字（收录数 / 评分数等） | `duration` 收敛（入场计数 ≤600ms，无动效时数字静态可读）；令牌色 + `tabular-nums`；`useInView` 触发；`prefers-reduced-motion` 直接显示终值 |
| 7 | `BlurText` | TextAnimations | motion | 无 | `TextAnimations/BlurText/BlurText.tsx` | 首页主标题轻入场（可选；不做逐字浮现/打字机/霓虹标题） | `animateBy='words'`、轻 blur、`duration≈180ms`；颜色 `--ink`；`reducedMotion` 下静态；首屏无动效时标题完整可读 |

### 不选用的类别（按规则）

- Animations 光标类（GhostCursor/GlowCursor/SplashCursor 等）：**不取**，用户已明确否决鼠标跟随。
- heavy 3D / 物理（ogl/three/matter/use-gesture）：**不取**。
- Components 复合导航/卡片（CardNav/PillNav/Dock 等）：**不接**，避免重构现有 SiteHeader/导航；现有卡片/导航只补 hover 与激活过渡。
- 索引"外部资源"列有值的组件（unsplash/picsum/jsdelivr/Google Fonts）：本批一律不取。

## 二、依赖与接入规则（按 integration.md）

1. **安装依赖**：`npm install motion`（在工程根，npm，不用 pnpm/yarn）；`package.json` 只新增 `motion` 一项。**不装** `@radix-ui/react-switch`（SquishSwitch 已实现开关），不装 `@hugeicons/*`。
2. **目录**：
   - 背景 / 文字动效：`components/effects/<Name>/<Name>.tsx`；
   - 控件：`components/ui/loader.tsx`、`components/ui/switch.tsx`、`components/ui/status-mark.tsx`。
   - 文件顶部 `"use client";`（双引号）；命名导出；类名合并用 `cn`（`@/lib/utils`）；不污染 `components/ui/` 以外的 shadcn 基础件。
3. **查重**：接入前在 `components/` 搜同名组件；已存在则复用，不拷第二份。
4. **图标**：本批无图标依赖；后续若补图标一律 `lucide-react`，不新增图标库。
5. **样式对齐**：只用语义类（`bg-canvas/surface/subtle`、`text-ink/ink-secondary/ink-muted`、`border-line/line-strong`、`text-primary/bg-primary/primary-tint`、状态色）；**禁止**硬编码 hex、紫色/蓝紫、霓虹、发光阴影、>8px 圆角堆砌；动效向 120/180ms 靠拢，装饰动画 ≤250ms。
6. **许可归属**：项目无 README，新建 `README.md`，补"致谢 / 许可"小节注明"UI 组件来自 React Bits（MIT），许可见技能 `vendor/react-bits/LICENSE.md`"；不删除该 LICENSE 文件。
7. **类型**：保留 props 类型，补全缺失类型；禁止 `any`；事件/Ref/CSSProperties 用 React 类型。
8. **清理**：定时器 / RAF / 事件监听 / ResizeObserver / IntersectionObserver 在 `useEffect` cleanup 释放；离开首页取消后台帧循环。

## 三、背景层硬约束（仅首页）

### 投放与开关
- 新增 `components/effects/AnimatedBackground.tsx`，在 `SiteFrame` 内最底层定位、`pointer-events-none`、`z-index` 最底，不拦截任何点击。
- 投放范围：**仅首页 `/`**；列表、详情、提交、个人中心、后台、认证页一律不挂背景层。
- 开关：`localStorage`（键 `bg-anim-enabled`）持久化，默认开启；首页放一个不抢眼的开关入口。关闭后回到纯静态 `--canvas`。
- 启动时机：页面空闲后再挂载（`requestIdleCallback` 或延迟挂载）；移动端 / 低端环境按颗粒度降载；切离首页即停止帧循环。

### 降级与可读性
- `prefers-reduced-motion: reduce` 下完全关闭背景动效与入场动效。
- WebGL / Canvas 能力不可用、或内存受限时：退回纯色 `--canvas`，**不报错、不黑屏、不残留空画布**。
- 卡片、正文、表头保持不透明 `--surface` 底；背景层不压在文字之上；正文与背景对比度 ≥4.5:1。
- 视觉低饱和、慢节奏，仅用主色淡调；不发光、不强渐变、不做环绕模型 / 大光带 / 装饰 blob。
- 背景层不得影响搜索、筛选、翻页、卡片点击等既有交互。

### 既有交互过渡（不动组件库）
- 卡片悬停：轻微上浮 + 边框 / 图标过渡，幅度克制；SiteHeader / MeNav / AdminNav / SiteIndexNav 补 hover 与激活位平滑过渡，时长 120/180ms。
- 复用现有 `fade-in`；不做打字机 / 逐字浮现 / 模糊大标题等营销 hero 效果。

## 四、红线（不可触碰）

- 不改 `prisma/schema.prisma`、不新增/修改迁移；
- 不改 `lib/` 既有契约、`app/api/**`、守卫、角色校验、状态机、计数回写；
- 不新增后端接口；背景动效与新控件纯前端；
- 业务文件不出现写死的 Tailwind 颜色与 `rounded-lg/xl/2xl/3xl`（令牌内除外）；
- 单文件不超过 1000 行；不提交真实密钥；不顺手重构无关代码、不加多余抽象层。

## 五、复核门禁（改完必须全绿）

- `npm run typecheck` exit 0
- `npm run lint:eslint` exit 0
- `npm run format:check` exit 0
- `npm run build` exit 0
- 裸色 / `rounded-lg` 及以上在 `app/`、`components/`（排除 `components/ui/`）0 匹配；
- `schema.prisma` 266 行、迁移 277 行不变；除本批新增/改动文件外，`lib/`、`app/api/**`、`prisma/` 其余文件 mtime 无改动。

## 六、视口与回归要点

- 1440×900 与 390×844：无横向溢出、无文字重叠；移动端可交互目标 ≥40px。
- 背景动效仅首页可见；切到其它路由不出现；开关关闭后纯静态。
- `prefers-reduced-motion` 下无动效；降级路径（WebGL/Canvas 不可用）纯色无报错。
- 既有链路抽查不受影响：收藏、评分、举报、提交资源、后台审核/批量/用户/举报处理；接口方法、路径、请求体、响应结构不变。

## 七、交付回报

列出：改动/新增文件清单、新增依赖（`motion` 版本）、每个选中组件的来源变体与适配点、背景动效技术与投放范围、开关与降级方案、四道门禁退出码、上述视口与回归要点结果；并注明 React Bits（MIT）归属。
