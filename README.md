# 资源收录站（resource-hub）

可检索、可筛选的第三方资源索引目录：浏览/检索外部资源链接，注册用户可收藏、评分、举报与提交资源，管理员审核后公开展示。

- 技术栈：Next.js 15（App Router）· React 19 · TypeScript · Tailwind CSS · Prisma 6 · PostgreSQL · Auth.js · motion · GSAP
- 视觉与交互规范：`DESIGN.md`；环境变量模板：`.env.example`
- 常用命令：`npm run dev`、`npm run build`、`npm run start`、`npm run typecheck`、`npm run lint:eslint`、`npm run format:check`
- 前台主题：`components/layout/SiteFrame.tsx` 为所有公开页面挂载 `theme-dusk`，审核后台由 `AdminShell` 挂载同一主题类；配合 `app/globals.css` 的 `html:has(.theme-dusk)` 统一改写语义色令牌（含 Portal 弹层），全站（含 `/admin` 与 `/403`）均为深红主题。首页背景为 Topography 等高线，资源列表页背景为 RippleGrid 点阵波纹，两者均支持关闭开关、`prefers-reduced-motion` 与移动端低档降级。
- 排印：`app/globals.css` 定义三个语义文字类 `.eyebrow`（12px 大写西文、.1em 字距）、`.display`（24–30px、600、balance）、`.meta`（等宽 tabular-nums），并统一 `text-wrap`、链接下划线、`::selection` 与 `font-synthesis: none`；字号阶梯与中文系统无衬线不变，未引入字体依赖。
- 文字动效：`components/ui/text/` 下 BlurText（首页主标题按字一次入场，≤600ms）与 ShinyText（首页「最近收录」eyebrow 流光），均保留 React Bits 许可并在减弱动效时输出静态文本；导航、表格、表单不加动效。
- 背景性能：`components/effects/background-support.ts` 探测 WebGL2 环境（硬件加速 / CPU 软件光栅化 / 不支持），按设备与 `prefers-reduced-motion` 选档，帧率持续偏低时仅在 full ↔ low 之间双向调节而不关闭动效；软件光栅化走超低分辨率低帧率轻量档。Topography / RippleGrid 限帧、降 DPR 与网格数，InfiniteSpiral 限帧。

## 线上访问与自动部署

- 托管平台：**Netlify**（Next.js 运行时插件 `@netlify/plugin-nextjs`，Node 22），构建配置见 `netlify.toml`。
- 数据库：Neon Serverless PostgreSQL（生产环境通过 `DATABASE_URL` 环境变量注入）。
- 默认线上地址：<https://resource-hub-zedlvz.netlify.app>（已公开访问，无需登录 Netlify）。
- 自定义免费域名：<https://resource-hub.bbroot.com>（`www.resource-hub.bbroot.com` 同步指向同一站点，HTTPS 由 Let's Encrypt 签发）。
- **GitHub 迭代自动上线**：Netlify 已通过 GitHub App 关联公开仓库 `zedlvz/resource-hub` 的 `main` 分支；向 `main` 推送提交后 Netlify 自动执行 `npx prisma generate && npm run build` 并发布新版本。
- 生产环境变量：`NEXTAUTH_URL` / `AUTH_URL` / `SITE_URL` 与正式域名保持一致；开启强制 HTTPS（`force_ssl`）后建议生产密钥与回调地址同步使用正式域名。

## 下载中心与小助手（6D）

- **范围**：包含下载源管理（`/api/download-sources`、`/api/admin/download-sources`）、下载任务（`/api/downloads`、`/api/downloads/[id]/action`）、设备配对与管理（`/api/downloads/devices*`）、小助手代理接口（`/api/agent/pair`、`heartbeat`、`tasks/pull`、`progress`、`reparse`）及小助手安装包下发（`/api/assistant-package`）。
- **安装包与 VISION 底线的边界**：收录进 `Resource` 表的第三方资源仍严格执行 `VISION.md` 底线（只存外链、不托管安装包）；`/api/assistant-package` 下发的是站点自有的桥接小助手程序，不是第三方收录条目。生产环境优先配置 `ASSISTANT_DOWNLOAD_URL`（307 跳转到外部对象存储/Release 地址），避免在托管服务器本地磁盘放大体积安装包。
- **设备配对码安全约定**：6 位数字配对码 10 分钟有效，数据库 `download_pair_codes` 仅保存 `codeHash`（HMAC-SHA256 hex，主键 `VARCHAR(64)`），不存明文；明文仅在签发时返回一次。核销通过 `updateMany` 原子置 `usedAt`（事务内创建设备），一次性消费，成功或过期后不可再用；设备令牌同样只存 SHA-256 哈希。
- **配对码密钥 `PAIR_CODE_HMAC_SECRET`（上线必填）**：仅服务端读取（禁止 `NEXT_PUBLIC_`），长度至少 32 字符（建议 `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"` 生成）。未配置时签发与核销接口返回 503，不回退明文；轮换密钥会使所有未核销配对码立即失效。部署迁移 `20261225150747_hash_download_pair_codes` 会清空历史配对码。
- **限流与安全**：签发按用户限流（每分钟最多 5 次）；核销失败按客户端 IP 限流（10 次/分钟后 429，成功清零），内存 Map 计数仅在单进程单实例且前置反代强制覆写 `X-Forwarded-For` 时有效，多实例扩容需改共享存储。
- **小助手安装包完整性头与元数据同步**：`/api/assistant-package` 的 200 本地流与 307 跳转均返回 `X-Package-Size-Bytes`、`X-Package-Sha256`，统一取自 `lib/downloads/assistant-release.ts`（当前 `SiteLinkAssistant-v1.3.4-bridge-win-x64.zip`：`ASSISTANT_PACKAGE_SIZE_BYTES = 229032737`，SHA-256 `ed7a9c65b4834a8dfb88676442911a0504531320b3c98f13a7ee726f09f51dfd`）。每次重打包小助手必须同步更新文件名、`ASSISTANT_PACKAGE_SIZE_BYTES`（用字节整数，以实际文件为准）、`ASSISTANT_PACKAGE_SHA256` 与大小展示标签；下载端以最终出流响应的 SHA-256 实测值核对文件，不依赖跳转响应的 `Content-Length`（Next 15 流式响应为 `chunked`）。
- **相关环境变量**（详见 `.env.example`）：`DOWNLOAD_SECRET_KEY`（解压密码 AES-256-GCM 密钥）、`PAIR_CODE_HMAC_SECRET`（配对码 HMAC 密钥）、`ASSISTANT_DOWNLOAD_URL`（可选，307 外链）、`ASSISTANT_PACKAGE_PATH`（可选，本地 zip 路径；不配外链也不配路径时代码回退开发机固定构建路径，服务器上无此文件会返回 503 `PACKAGE_NOT_READY`）、`NEXT_PUBLIC_ASSISTANT_REPO_URL`（可选，小助手公开源码仓库链接）。
- **官方代码仓与小助手发布地址**：
  - 本站源码（公开）：<https://github.com/zedlvz/resource-hub>
  - 小助手源码与安装包 Release（公开）：<https://github.com/zedlvz/site-link-assistant>，当前安装包直链 <https://github.com/zedlvz/site-link-assistant/releases/download/v1.3.4/SiteLinkAssistant-v1.3.4-bridge-win-x64.zip>（已验证匿名可下与哈希一致）。本地 `.env` 已填好对应两个变量；部署上线时须在托管平台同步配置 `ASSISTANT_DOWNLOAD_URL` 与 `NEXT_PUBLIC_ASSISTANT_REPO_URL` 并重新构建。

## 致谢 / 许可

- 首页背景点阵地形 **Topography**、3D 螺旋图片轮播 **InfiniteSpiral**、弧形输入栏 **CurvedInput**、弧形滚轮选择器 **OptionWheel**、胶囊导航 **PillNav**、交错展开菜单 **StaggeredMenu**、可撕票券 **TearTicket**、点阵波纹背景 **RippleGrid**（资源列表页）、按字模糊入场 **BlurText**、解密文字 **DecryptedText**，以及页面加载器 **LatticeLoader**、开关 **SquishSwitch**、状态标记 **StatusMark**、数字入场 **CountUp** 的原始实现来自 **React Bits（MIT）**：<https://reactbits.dev>（以上组件均已按项目语义色、圆角与动效规范改造；文字组件位于 `components/ui/text/` 与 `components/ui/`，同目录附 MIT 许可）。以及本轮新增的首页 LogoLoop / Noise / AnimatedContent / ScrollReveal / ClickSpark / StarBorder / Magnet / GlareHover / ShinyText 与列表页 FadeContent（部分位于 `components/effects/`）同样基于 React Bits 的 ts-tailwind 变体改造并保留署名。许可见技能副本 `vendor/react-bits/LICENSE.md` 及本项目随附的 `LICENSE-react-bits.md`（MIT + Commons Clause）。
- 图标来自 `lucide-react`（ISC）。
- 在线工具「简繁转换」内置单字对照数据取自 OpenCC 单字表（Apache-2.0：<https://github.com/BYVoid/OpenCC>），运行时纯本地离线转换。
- 邮件发送使用 `nodemailer`（MIT），动画运行时使用 `motion`（MIT）与 `gsap`（GreenSock 标准许可）。
