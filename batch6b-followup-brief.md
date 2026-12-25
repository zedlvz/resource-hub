# 批次 6B · 复核整改补充简报（第二轮）

> 承接 `batch6b-visual-brief.md`。门禁第一轮复核结论：四道门禁中 typecheck / eslint / build 通过，**format:check 未过**；后端契约、schema/迁移、库计数无残留。
> 用户已拍板：**保留深红暗色主题、保留 gsap 与已接入的越界组件**；本批只做死代码清理、令牌对齐、格式与对比度整改。
>
> 工程目录：`C:\Users\LVZ\WorkBuddy\2026-12-24-17-45-27`

## 一、已确认事实（复核记录）

### 已落地的简报内组件
- `LatticeLoader` → `components/ui/loader.tsx` ✅
- `SquishSwitch` → `components/ui/switch.tsx` ✅
- `StatusMark` → `components/ui/status-mark.tsx`（被 `SubmitReceipt.tsx` 使用）✅
- `CountUp` → `components/effects/CountUp/` ✅
- `BlurText` → `components/ui/text/BlurText.tsx` ✅
- `DotGrid` → `components/effects/DotGrid/`，但**未被任何页面挂载**（见死代码）
- `Particles` 未建（备选背景，可不补）

### 已接入并保留的越界组件（用户同意，不再回退）
Topography（首页背景）、RippleGrid（资源列表页背景）、InfiniteSpiral（FeaturedSpiral）、OptionWheel（CategoryWheel）、PillNav（MeNav）、StaggeredMenu（SiteMenu）、TearTicket（SubmitReceipt）、CurvedInput（HeroSearch）、DecryptedText（首页眉标）、FeaturedSpiral、CategoryWheel、HeroSearch。
依赖：`motion`（已批准）+ `gsap`（已批准，用于 StaggeredMenu / MaskedHeading）。

### 死代码（本批必须清理）
1. `components/effects/MaskedHeading/MaskedHeading.tsx` —— 全站 0 处引用，整目录删除。
2. `components/effects/DotGrid/DotGrid.tsx` —— 仅被未挂载的 `AnimatedBackground` 组件引用；`useBackgroundEnabled` hook 被 `HomeBackground` / `ResourcesBackground` / `BackgroundToggle` 复用，**先把该 hook 迁到 `components/effects/background-support.ts`（或保留在原文件并移除未用的组件默认导出）**，确认 HomeBackground 等三处 import 不断链后，再删除 `AnimatedBackground` 未挂载的组件本体与整个 `DotGrid/` 目录。

## 二、必改项（复核前必须全部完成）

### 1. 死代码清理
- 删除 MaskedHeading 整目录；删除未挂载的 DotGrid 与 AnimatedBackground 组件本体。
- 清理后全局搜索上述组件名，确认无残留 import、无悬空引用；`useBackgroundEnabled` 行为不变（localStorage 键 `bg-anim-enabled`、默认开启、跨组件同步）。

### 2. format:check 清零
- 当前 `public/brand/preview.html` 格式不符导致 `format:check` exit 1；跑 `npm run format` 修该文件，或确认该静态预览纳入 `.prettierignore`。
- 不得为过检查把源码格式化关掉。

### 3. 裸色 / 圆角换令牌（深色主题对齐）
- 以下硬编码 hex 全部改为项目 CSS 变量（`--dusk-*` / 既有语义令牌），不写死颜色值：
  - `components/effects/Topography/palette.ts`：`#130607` / `#9a2528` / `#e0343a`
  - `components/effects/Topography/Topography.tsx`：`#4f7cff`
  - `components/effects/RippleGrid/RippleGrid.tsx`：`#ffffff`（2 处）
  - `components/resources/ResourcesBackground.tsx`：`#e0343a`
  - `components/brand/SiteLogo.tsx`：`#60A5FA` / `#111827` / `#B45309` / `#F7F8FA`（对齐 dusk 令牌或 brand 本地令牌，登记到 `tailwind.config.ts` / globals.css）
- `rounded-full` 收敛到令牌圆角（`rounded-md` 6px / `rounded-lg` 8px），不保留 >8px 大圆角。
- 复扫 `app/`、`components/`（排除 `components/ui/`）：裸 hex 与 `rounded-lg/xl/2xl/3xl/full` 0 匹配。

### 4. 深色主题对比度核验
- 深色主题下，正文 / 次要文字 / 弱提示文字对背景对比度 ≥4.5:1；交互态文字对其背景同样达标。
- 回报关键组合（底色 × 文字色 × 实测对比度）；不达标就调亮文字或调暗底色，不靠发光补救。

### 5. README / 许可同步
- 删除已移除的 MaskedHeading 条目；最终 React Bits 组件名单与实际文件一致。
- 保留 React Bits（MIT）归属与 gsap 许可说明；图标仍为 lucide-react。

### 6. 既有改动行为复核
- 被批量改动的既有 ui 组件（button / badge / empty-state / pagination / alert / empty 等）与既有页面/导航，逐处确认**只调整样式、未动行为与契约**；发现行为改动要回退。
- 不顺手重构无关代码、不加多余抽象层。

### 7. 背景层约束复核
- 背景仅挂在已确认页面；非首页背景不得压在正文/卡片之上，`pointer-events-none`、可被 localStorage 开关关闭、`prefers-reduced-motion` 关闭、WebGL2 不可用退回纯色。
- 列表页 RippleGrid 属已接受越界；补一行说明写入 DESIGN.md（深色主题、背景组件清单与降级路径）。

## 三、红线（不变）

- 不改 `prisma/schema.prisma`、不新增/修改迁移；
- 不改 `lib/` 既有契约、`app/api/**`、守卫、角色校验、状态机、计数回写；不新增后端接口；
- 单文件不超过 1000 行；不提交真实密钥；不引外部图床/字体 CDN。

## 四、复核门禁（改完必须全绿）

- `npm run typecheck` exit 0
- `npm run lint:eslint` exit 0
- `npm run format:check` exit 0
- `npm run build` exit 0
- 裸色 / 大圆角 0 匹配；`schema.prisma` 266 行、迁移 277 行不变；除本批文件外 `lib/`、`app/api/**`、`prisma/` 其余 mtime 无改动。

## 五、交付回报

列出：删除的死代码文件、令牌替换清单、对比度实测结果、README 同步点、四道门禁退出码、背景开关/降级复核结果。
