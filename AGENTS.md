# AGENTS.md · 项目操作规矩

> 给后续 Agent 的可执行规则。保持短；同一个问题出现至少两次、有真凭实据才允许新增规则；规则字数只减不增，精简需用户确认。

## 技术栈
- 框架：Next.js 15（App Router）+ TypeScript
- 样式：Tailwind CSS + shadcn/ui
- 数据库：PostgreSQL 16 + Prisma
- 认证：Auth.js（NextAuth v5）Credentials + Session Cookie
- 校验：Zod（前后端共用 schema）
- 部署：境外 VPS + Docker Compose（Web / Postgres / Nginx）

## 目录约定
- `app/`：路由页面与 Route Handlers
- `prisma/`：schema、迁移、示例数据
- `components/`：可复用 UI 组件（shadcn 放 `components/ui/`）
- `lib/`：数据库客户端、鉴权、工具函数
- `public/`：静态素材；素材用本地相对路径，不引会过期的 CDN 图床

## 编码规矩
1. 单文件默认不超过 **1000 行**；超了先拆分再继续。
2. 类型完整：接口出入参过 Zod；数据库模型用 Prisma 类型，不写 `any`。
3. 机械问题（格式、排序、未用变量）交给 ESLint/Prettier，不手工纠结。
4. 只做当前任务要求的改动；不顺手重构旧代码、不加多余抽象层。
5. 新功能/新开关必须用户明确要求，不默认启用。

## 提交前检查（安检门）
- ESLint + Prettier 通过；无未使用变量、无类型错误。
- 链接/邮箱等输入过 Zod 校验。
- 改动对照 `VISION.md` 逐条比对，不违背底线。
- 涉及鉴权、密码、密钥的改动单独标记审查。

## 测试规矩
- 优先 E2E（真实用户流程：注册→提交→审核→浏览→收藏举报）。
- 不靠 AI 自写单测凑覆盖率；不为通过而改测试。
- 测试与实现矛盾时先停下说明，不迁就测试。

## 安全红线
- 密钥只进后端环境变量（`.env` / `.env.example` 模板），不进前端代码与 git 仓库。
- 密码 argon2/bcrypt 哈希存储；会话 Cookie 为 HttpOnly、Secure（生产）、SameSite。
- 管理员接口服务端校验 `role === admin`；归属校验本人/管理员。

## 规则维护
- 踩一次坑不直接加规则；同类问题复现两次以上、有证据后，再提议写入本文件。
- 精简规则由 Agent 提议、用户确认后生效；本文件只减不增。
