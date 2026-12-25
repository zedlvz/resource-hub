# 批次 6A · 功能补齐开工简报（邮件 / 环境变量 / 合规页 / 管理员初始化核对）

> 阶段六第一批：只补上线所需的功能缺口与基础可用页面，**不做视觉美化**（视觉留 6B）。本批由 WorkBuddy 开发，MainAgent 独立复跑门禁与回归后放行。
>
> 工程目录：`C:\Users\LVZ\WorkBuddy\2026-12-24-17-45-27`
> 基线：阶段五批次三已核验通过；schema 266 行、迁移 277 行；后端 lib 与 app/api 既有契约不得改动。

## 一、本批范围

### A. 邮件发送模块（新增 `lib/mail.ts`）
1. 新增依赖 `nodemailer`（dependencies）与 `@types/nodemailer`（devDependencies）；Node 22 兼容版本。
2. 从环境变量读取 SMTP 配置，变量名在 `.env.example` 中定义并与代码严格对齐：
   - `SMTP_HOST`（QQ 邮箱：`smtp.qq.com`）
   - `SMTP_PORT`（`465`，SSL）
   - `SMTP_USER`（发信账号，QQ 邮箱）
   - `SMTP_PASSWORD`（QQ 邮箱 SMTP 授权码，非登录密码）
   - `MAIL_FROM`（发件显示地址）
   - `SITE_URL`（拼邮件链接用；回退顺序：`SITE_URL` → `AUTH_URL` → `NEXTAUTH_URL`）
3. 导出两个函数：
   - `sendVerifyEmail(email, token)`：验证邮件，链接 `${SITE_URL}/verify-email?token=<token>`；
   - `sendResetEmail(email, token)`：重置邮件，链接 `${SITE_URL}/reset-password?token=<token>`。
4. 邮件含纯文本正文与简单 HTML 正文；标题、署名使用站名（`资源收录站`）；不内联第三方资源。
5. 发信错误只记录服务端日志，**不向前端泄露 SMTP 主机、账号、授权码或错误细节**。
6. 未配置 SMTP（缺关键变量）时：
   - 开发环境：保留现有回传 token 的联调行为；
   - 生产环境：不得静默吞掉，应记录错误并按接口约定返回明确失败，不假装已发送。

### B. 认证路由接入邮件
1. `app/api/auth/register/route.ts`：创建用户后调用 `sendVerifyEmail`；生产环境不再回传 `devVerifyToken`（开发环境保留回传便于联调）。账号已创建，发信失败不回滚账号，但需记录日志。
2. `app/api/auth/forgot-password/route.ts`：写入重置 token 后调用 `sendResetEmail`；生产环境不回传 `devResetToken`；继续保持**不泄露邮箱是否已注册**的响应（`{ ok: true }`）。
3. `verify-email`、`reset-password` 路由的令牌消费逻辑保持现状，不改。

### C. 环境变量模板 `.env.example`
1. 补齐 A 节 SMTP 与站点变量，逐项注释用途、是否必填、示例值。
2. 变量名与代码实际读取项一一对应；未被代码读取的占位变量（如首版外链阶段的 `STORAGE_*`）可保留为注释占位，但要标明"首版未启用"。
3. `ADMIN_INIT_EMAIL` 保留为占位；本批不在代码里写死默认密码。

### D. 合规页面（基础可用，不做美化）
1. 新增路由：`/terms`、`/privacy`、`/copyright`（章节内容取自 `legal/terms.md`、`legal/privacy.md`、`legal/copyright.md`）。
2. 为避免引入 Markdown 解析依赖，章节直接以结构化 JSX 写入页面（标题、段落、列表）；不新增 md/remark 解析器。
3. `components/layout/SiteFooter.tsx` 增加三个入口链接：用户协议 / 隐私政策 / 版权投诉。
4. 排版沿用现有页面结构与 ui 组件，基础可读即可；配色、间距、图标等视觉打磨留 6B。

### E. 管理员初始化核对（先核对，最小改动，报我核验）
1. 现状：`prisma/seed.ts` 中 admin 的 `passwordHash` 为 `null`，登录 `authorize` 要求存在密码哈希并通过 `compare`，即种子管理员当前无法直接登录。
2. 核对上线时管理员如何获得可用密码（环境变量初始化 / 首次进入强制设置密码 / 其它最小方案），**不得在代码或 seed 里写死默认密码**。
3. 若需要改动 seed 或认证初始化逻辑，限定最小改动；改动前在交付说明里列出方案，由 MainAgent 核验后再落地。

## 二、红线（不可触碰）

- 不改 `prisma/schema.prisma`、不新增/修改迁移；
- 不改 `lib/api.ts`、`lib/validation.ts`、`lib/resource-service.ts`、`lib/admin-service.ts`、`lib/admin-validation.ts`、`lib/admin-page.ts`、`lib/audit.ts` 的既有契约；
- 不改既有服务端守卫、角色校验、资源归属判断、状态机、计数回写逻辑；
- 既有接口的方法、路径、请求体、响应码与错误码不变；
- 业务页面不得引入写死的 Tailwind 颜色与 `rounded-lg/xl/2xl/3xl`（沿用设计令牌）；
- 单文件不超过 1000 行；不提交真实密钥到仓库。

## 三、门禁（MainAgent 复跑，全 exit 0 才放行）

- `npm run typecheck`
- `npm run lint:eslint`
- `npm run format:check`
- `npm run build`
- 裸色 / 大圆角 grep：`app/`、`components/`（排除 `components/ui/`）0 匹配；
- `schema.prisma` 266 行、迁移 277 行不变；
- `lib/` 除新增 `mail.ts` 外，既有文件 mtime 无改动；`app/api/**` 除 register/forgot-password 接入发信外无改动。

## 四、回归清单

1. 注册：开发环境仍回传验证令牌；接入发信后用户记录、角色、会话行为不变。
2. 找回密码：响应不泄露邮箱是否注册；重置链接令牌消费后置空。
3. 三个合规路由可访问，Footer 三个链接可达；页面在 1440 与 390 宽度下无横向溢出。
4. 抽查既有互动链路 fetch 方法/路径/body 未变：收藏、评分、举报、提交资源、后台审核/批量/用户/举报处理。
5. 生产构建可正常生成全部路由。

## 五、已知风险与注意

- QQ SMTP 使用授权码（非登录密码），465 端口 SSL；授权码只进服务器环境变量。
- 邮件链接 base URL 需正确处理反向代理与子路径；线上域名确定后回填 `SITE_URL`。
- 免费邮箱发信可能进垃圾箱，6C 上线时需实测收件与链接可达。
- 本批不接入对象存储上传、不做 3D 背景、不做深色模式。
