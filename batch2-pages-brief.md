# 批次二施工简报 · 详情 / 提交 / 个人中心 / 后台套样式

> 阶段五第 3 步第二批。第一批（首页 `/`、列表 `/resources`）已核验通过。
> 本批只做**呈现层**改造：套用 `components/ui/` 组件与语义令牌，清理残留裸色与大圆角。
> 开工前必读：`DESIGN.md`、`design-contract.md`、`implementation-handoff.md`、`PROPOSAL.md` §8。

## 一、范围（按链路分组）

### A. 详情链路
- `app/resources/[id]/page.tsx`
- `app/resources/[id]/not-found.tsx`
- `app/resources/[id]/loading.tsx`
- `components/ResourceActions.tsx`（收藏 / 评分 / 举报，客户端组件）

要点：
- 头部信息、外链按钮、元信息 `dl`、截图/封面、相关资源区块，全部改用 Card / Tag / Badge / Button / EmptyState / Skeleton。
- 外链按钮用 `Button variant="outline"` 或次级按钮，不再手写 `bg-blue-600 text-white`；`target="_blank" rel="noopener noreferrer nofollow"` 保持不变。
- 外链风险提示条用 `Alert variant="warning"`；`ResourceIcon` 已支持字母占位，详情页图标复用它，不要再写一套蓝色字母块。
- `ResourceActions`：收藏按钮、评分 1–5、举报区块改用 Button / Select / Textarea / Label；举报弹窗优先用现有 `components/ui/dialog.tsx`；成功提示 `Alert`/`success` 语义、错误提示 `danger` 语义；保留 `loading` 禁用态与 `aria-busy`。
- 未登录分支保留"登录后可收藏、评分与举报"的引导链接，样式换成令牌语义。

### B. 提交链路
- `app/submit/page.tsx`
- `components/SubmitForm.tsx`

要点：
- 原生 `input/select/textarea` 映射到 `Input` / `Select` / `Textarea` / `Label`；分组栅格、间距沿用 4px 基准。
- 平台、标签、开源等复选框：优先补一个 `components/ui/checkbox.tsx`（`@radix-ui/react-checkbox` 依赖已装，按现有 shadcn 写法 + 令牌语义，不引 v4-only 语法）；如不补组件，原生 checkbox 也必须套令牌边框/焦点环，不得留默认灰。
- 提交按钮用 `Button`（default，`size="lg"`，loading 文案保留）；错误信息用 `danger` 语义 + `InputError`/`Alert` 风格；成功态区块用 Card + 提示。
- 表单字段、Zod 校验、提交接口与提交后的状态文案（待审核 / 可疑关键词复核）一律不变。

### C. 个人中心 `/me/*`
- `app/me/layout.tsx`（概览/收藏/评分/举报/提交 导航）
- `app/me/page.tsx`（统计卡片）
- `app/me/favorites/page.tsx`、`me/ratings/page.tsx`、`me/reports/page.tsx`、`me/submissions/page.tsx`

要点：
- 布局导航链接换成 `primary` 语义；统计卡片用 Card，数字 `tabular-nums`。
- 列表项复用 Card / Tag / Badge；状态文案用 `Badge` + `statusVariant()` 映射；空态用 `EmptyState`，加载用 `Skeleton`，错误用 `Alert` + 重试按钮。
- 分页沿用现有 `Pagination` / `PaginationBar`；客户端 fetch 逻辑、入参、计数与状态显示规则不变。

### D. 后台 `/admin/*`
- `app/admin/page.tsx`、`admin/resources/page.tsx`、`admin/users/page.tsx`、`admin/reports/page.tsx`、`admin/logs/page.tsx`、`admin/error.tsx`、`admin/loading.tsx`
- `components/admin/AdminResourcesClient.tsx`、`AdminUsersClient.tsx`、`AdminReportsClient.tsx`、`AdminLogsClient.tsx`、`utils.tsx`

要点：
- 筛选条复用 `FilterBar` + `Input`/`Select`/`Label`；表格复用 `Table`（表头吸顶、行高 ≥44px、横向滚动）；操作按钮用 Button 变体；状态徽章用 Badge + `statusVariant()`。
- 页面顶层"参数不合法 / 区间不合法"错误块用 `Alert variant="error"`；后台骨架用 `Skeleton` 替换手写 `animate-pulse` 灰块。
- `utils.tsx` 内红绿状态映射改为语义变体，不再手写 `border-red-200 bg-red-50 text-red-700` 等。
- **审核动作（通过/驳回/精选/下架/恢复/封禁/批量）的服务端校验、归属与权限判断一行不改**，只换呈现。

### E. 认证页与 403（顺手清裸色，不改逻辑）
- `app/login/`、`register/`、`forgot-password/`、`reset-password/`、`verify-email/`、`app/403/page.tsx`

要点：只把裸色/大圆角换成令牌与按钮组件；表单校验、跳转、错误文案不变。

## 二、裸色 / 圆角 → 令牌映射表

| 旧写法（禁止保留） | 新写法 / 组件 |
|---|---|
| `text-blue-600/700` 链接 | `text-primary hover:text-primary-hover` |
| `bg-blue-600 text-white` 主按钮 | `Button` default 变体 |
| `bg-blue-50 text-blue-700` 蓝标签 | `Tag variant="primary"` |
| `bg-gray-100` 中性标签 | `Tag variant="neutral"` |
| `text-gray-600` 正文 | `text-ink-secondary` |
| `text-gray-500` 次要说明 | `text-ink-muted` |
| `text-gray-800` 主文字 | `text-ink` |
| `text-red-600/700`、`border-red-200 bg-red-50` | `danger` 语义 / `Alert variant="error"` |
| `text-green-700` 成功 | `text-success` |
| `border-amber-200 bg-amber-50 text-amber-800/700` | `warning`/`accent` 语义 / `Alert variant="warning"` |
| 已收藏高亮 `border-blue-600 bg-blue-50 text-blue-700` | `primary` 语义 outline/tint |
| 评分选中 `bg-amber-400 text-white` | `accent` 语义 |
| `bg-red-600 text-white` 危险操作 | `Button variant="destructive"` |
| `rounded-lg`（8px）卡片 | `rounded-md`（6px） |
| `rounded`（标签） | `rounded-sm`（4px） |
| `bg-gray-100/50 animate-pulse` 骨架 | `Skeleton` 组件 |
| 裸 `border` / `hover:border-blue-500` | `border-line` / `hover:border-line-strong` |

令牌与语义类以 `tailwind.config.ts`、`app/globals.css :root` 为准；不在组件里写任何 HEX 色值。

## 三、红线（本批一律不动）
- 不改任何 API 路径、请求/响应字段、Zod schema、状态机流转。
- 不改 Prisma schema 与迁移；交付后 `prisma/schema.prisma` 仍 266 行、迁移仍 277 行。
- 不改服务端守卫：`requireUser()`、`role === admin`、本人/管理员归属校验、非公开状态对访客隐藏。
- 不改收藏/评分/举报的 fetch、幂等与计数联动逻辑。
- 不新增插画、渐变、营销 hero；不抓取第三方图片；图标外链失效走字母占位。
- 单文件 <1000 行；不做顺手重构、不加多余抽象。

## 四、交付前自检门禁（全部退出 0）
1. `npm run typecheck`
2. `npm run lint:eslint`
3. `npm run format:check`
4. `npm run build`
5. 改造过的 `app/`、`components/` 业务文件内 grep 不得出现 `blue-/gray-/slate-/red-/green-/amber-<数字>` 与 `rounded-lg`（`components/ui/` 与 `:root` 定义除外）。
6. 视口：1440×900 与 390×844 无横向溢出；可交互元素触控目标 ≥40px（移动端）；卡片标题单行截断、简介两行截断、元信息等宽数字对齐。
7. 六态覆盖：loading / empty / error / partial / success / permission 均有明确下一步动作。

## 五、本批不做（留批次三）
- `emil-design-eng` 抠按钮按压/焦点、Dialog 与过渡细节。
- `taste-skill` 去模板感（避免卡片套卡片、强化索引与元信息节奏）。
- `design-review` + `impeccable` 终审与复验。
