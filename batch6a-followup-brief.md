# 批次 6A 收尾指令（两处小改，复核后放行 6B）

> 基于 6A 核验结论，仅做下列两处最小改动；红线、既有后端契约、schema、迁移一律不动。改完复跑四道门禁并回报。

## 改动 1：找回密码消除邮箱枚举侧信道

文件：`app/api/auth/forgot-password/route.ts`

- 现状：SMTP 已配置但 `sendResetEmail` 抛错时，catch 分支返回 500「重置邮件发送失败，请稍后重试」；而已注册邮箱 500、未注册邮箱 200，存在枚举侧信道。
- 改为：发信失败同样返回 `{ ok: true }`，不向前端暴露失败；错误仍由 `lib/mail.ts` 在服务端日志记录（动作 + 错误码，不含主机/账号/授权码/底层消息）。
- 保留既有行为：
  - 未注册 / 非 active 账号：返回 `{ ok: true }`；
  - 生产环境未配置 SMTP 的预检 500 保持不变（先于邮箱查询，不区分存在性）；
  - 生产环境不回传 `devResetToken`；
  - 响应结构、方法、路径不变。

## 改动 2：管理员初始化读取环境变量（方案 A）

文件：`prisma/seed.ts`

- 现状：种子管理员 `email` 硬编码为 `admin@example.com`，且 `passwordHash` 为 null，无法密码登录。
- 改为：管理员邮箱读取 `process.env.ADMIN_INIT_EMAIL`，未设置时回退 `admin@example.com`，例如：
  `email: process.env.ADMIN_INIT_EMAIL ?? "admin@example.com"`
- 约束：
  - 不写死任何默认密码，不新增密码哈希；
  - 不改 schema、不改迁移、不动认证契约与 `lib/auth.ts`；
  - 角色仍为 `admin`、`status: active`、`emailVerified: true`，其余种子数据不变；
  - `ADMIN_INIT_EMAIL` 与 `DATABASE_URL` 一样由运行环境（服务器/平台环境变量）注入；本地联调在 `.env` 设置即可。
- 说明：seed 为 upsert 且 `update: {}`，已有库不会更新既有管理员邮箱；6C 上线为 Neon 空库重建，不存在此问题。本地旧库如需对齐，手动 UPDATE 或重建 seed。

## 复核门禁（改完必须全绿）

- `npm run typecheck` exit 0
- `npm run lint:eslint` exit 0
- `npm run format:check` exit 0
- `npm run build` exit 0
- 裸色 / `rounded-lg` 及以上在 `app/`、`components/`（排除 `components/ui/`）0 匹配；
- `prisma/schema.prisma` 266 行、迁移 277 行不变；
- 除上述两个文件外，`lib/`、`app/api/**`、`prisma/` 其余文件 mtime 无改动。

## 回归要点

- 找回密码：已注册与未注册邮箱在「发信失败」场景下响应完全一致（均 `{ ok: true }`）；未知邮箱不额外发信。
- 注册：生产未配置 SMTP 仍预检 500、不建号；成功路径与既有响应结构不变。
- seed 执行后管理员邮箱取 `ADMIN_INIT_EMAIL` 占位值，未设环境变量时回退 `admin@example.com`。

## 交付回报

列出：改动文件清单、seed 管理员邮箱取值逻辑、四道门禁退出码、上述回归要点结果。
