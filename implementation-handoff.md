# 施工交接 · 阶段五

## 必读文件

1. `DESIGN.md`（视觉方向与可执行规范，九段式）
2. `design-contract.md`（证据、保留/调整/禁抄、风险与门禁）
3. `PROPOSAL.md` §8、`VISION.md`、`AGENTS.md`（产品底线与编码规矩）

## 执行顺序（skill 链路）

1. `shadcn`：安装依赖与 `components.json`，在 `components/ui/` 生成 Button / Card / Badge / Input / Select / Textarea / Skeleton / Alert / Dialog / Table / Pagination / EmptyState；引入 `cn()` 工具。
2. `frontend-ui-engineering`：把语义令牌写入 `app/globals.css` 并映射 `tailwind.config.ts`；搭 `SiteHeader` / `AdminShell` 与响应式布局，落实加载/空态/错误/禁用/部分数据状态。
3. 页面打磨：首页 `/`、列表 `/resources`、详情 `/resources/[id]`、提交 `/submit`、个人中心 `/me/*`、后台 `/admin/*` 全部套用同一套组件与令牌。
4. `emil-design-eng`：抠按钮按下/焦点、Dialog 驳回原因与删除确认、Skeleton 与筛选过渡细节。
5. `taste-skill`：消除模板感（避免卡片套卡片、渐变与大圆角；强化索引栏与等宽元信息节奏）。
6. `design-review` + `impeccable`：自查布局、文字、对比度、交互与可访问性，修正问题后复验。

## 硬约束

- 令牌：`--canvas #F7F8FA` / `--surface #FFFFFF` / `--border #E2E6EE` / `--ink #111827` / `--primary #1D4ED8` / `--accent #B45309`；圆角 `4/6/8px`；间距 4px 栅格；字号 `12/13/14/16/18/20/24/30`。
- 布局：`max-w-[1280px]`，桌面左侧索引 `224px`，卡片 3/2/1 列（≥1024 / 768–1023 / <768）；主按钮最小高 `40px`。
- 素材：不抓取第三方图片；图标外链失效时回退为字母占位；不新增插画、渐变或营销 hero。
- **不动**接口契约、状态机、Prisma schema、迁移与服务端鉴权；不改动任何 API 路径与返回字段。

## 第一个可验收产物

首页 `/` 与列表 `/resources` 使用同一套 shadcn 组件与令牌完成渲染：桌面 1440×900 左侧索引栏 + 3 列卡片、移动 390×844 单列无溢出；筛选条、空态、骨架、分页均来自 `components/ui/`，且 URL 筛选契约保持不变。
