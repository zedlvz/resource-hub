# 后续事项 BACKLOG（阶段五之后逐项排期）

> 按计划：先完成最初六阶段主线（功能 + 部署上线），再做美化与增强。本文件只留痕，不在阶段五批次三内实现。

## 一、美化类（用户已明确的后续方向）

### 3D 动画网页背景（优先级：部署前后单列一步）
- **目标**：在页面最底层加 3D 动画氛围层，不抢占内容注意力。
- **待用户定**：效果方向（粒子漂浮 / 旋转几何体网格 / 光带流体 / 环绕 3D 模型）；投放范围（建议仅首页，列表/详情/后台保持干净）；是否提供动效开关。
- **技术倾向**：Three.js + React Three Fiber（立体模型）或轻量 shader（简单漂浮）；按需引入，控制主包体积。
- **硬约束**：
  - 内容卡片保持不透明/半透明底，正文对比度 ≥4.5:1，背景不得盖过文字；
  - 页面加载完成后再渲染背景；手机、省电模式、WebGL 不可用时自动退回纯色 `#F7F8FA`，不报错、不黑屏；
  - 动效默认缓慢、低饱和；提供关闭开关，机器卡顿/晃眼可切回纯色；
  - 先做可独立开关的背景层组件，仅试首页，跑顺再决定是否推广。
- **时机**：阶段五终审通过、阶段六部署收尾前后；不混入批次三交互打磨。

## 二、已知技术债（部署前后按需处理）
- **资源去重**：当前全量内存比对，数据量上来后改为 DB 查询 / 唯一索引。
- **邮件服务**：尚未接入；dev 环境回传令牌，生产不返回。需邮件服务商与凭证。
- **对象存储**：尚未接入，截图/封面暂走外链。
- **全文检索**：前端关键词 ILIKE，量大后换 GIN 全文索引。
- **深色模式**：6B 已落地为前台 `.theme-dusk` 深红暗色主题（`globals.css` 的 `html:has(.theme-dusk)` 覆盖块 + `SiteFrame` 挂载，后台 /admin 不带此类）；令牌在 `--dusk-*`，正文/次要/弱提示对比度实测 ≥7.19:1。后续若做跟随系统/手动切换，需补一套浅色令牌联动。

## 二、补、6B 视觉打磨遗留（2026-12-25）
- **shader 兜底色值**：RippleGrid / Topography / utils 内仍有少量 hex 兜底默认值与颜色探测白板（#ffffff、#4f7cff），实际渲染色由 dusk 令牌 props 注入；palette.ts 为 `--dusk-*` 的 RGB 镜像。后续重构 shader 组件时可统一改为令牌常量，当前不影响界面配色。
- **img 标签 warning（2 处）**：InfiniteSpiral、PillNav 用 `<img>`，素材为本地 `/media/covers/*.svg`，无外链；后续可迁 `next/image` 消除 eslint warning。
- **背景投放范围**：除首页 HomeBackground（Topography）外，资源列表页也挂了 ResourcesBackground（RippleGrid），属已接受的越界；其余路由未挂背景层。
- **动效依赖**：`motion`（批准）+ `gsap`（批准，用于 StaggeredMenu）；无 three/heavy。React Bits（MIT）归属见 README 与 `LICENSE-react-bits.md`。
- **verify-email StrictMode 双请求**：dev StrictMode 下 `/verify-email` 的 useEffect 会发两次验证请求，第一次成功后第二次（令牌已消费）把提示覆盖为"链接无效或已过期"；邮箱实际已验证成功，生产构建只请求一次不复现。如需修，可在请求成功后锁定状态或用 ref 防重入，不在批次三范围。
- **nodemailer 版本审计**：当前用 nodemailer@^8.0.11（next-auth peer 范围限制，装 11.1.0 需 legacy-peer-deps）；npm audit 对 ≤10.1.3 报 high。本站仅发固定模板邮件、无附件/raw/多收件人，暴露面小；待 next-auth peer 放开后再升级。
- **register 响应 emailVerified 回显**：注册接口响应 select 回显 `emailVerified: true`，但库默认 false、验证消费后才置 true；仅为响应回显，不影响库值，后续可改为返回库内实际值。

## 三、部署阶段六：已定决策（免费路线）与待落地项
- **已定**：免费域名；应用走免费托管额度；数据库 Neon 免费档（QQ 邮箱 2151053518@qq.com 注册）；邮件走 QQ 邮箱 SMTP 授权码；合规文案由助手生成（legal/ 下 terms、privacy、copyright）；Logo 留后设计；初始管理员邮箱 2151053518@qq.com；站名/slogan 沿用现有。
- **待落地时获取**：免费域名申请结果（正式 URL、DNS）、免费托管平台与规格、Neon 连接串与库账号密码、QQ SMTP 授权码。
- **阶段六工程待补**：
  - 邮件发送模块（当前无 nodemailer/发送实现，生产不发信），接 QQ SMTP；
  - `.env.example`、环境变量清单；按所选托管补部署配置（PaaS 路线可不要 Docker Compose；若走 VPS 再补 Dockerfile/compose/Nginx）；
  - 合规页面（用户协议 / 隐私 / 版权投诉）落地为路由，并在 SiteFooter 加入口；
  - 生产鉴权、Cookie Secure、安全头、CORS 与上线 10 条回归。

## 四、运行备忘
- 生产 `next start` 需 `AUTH_TRUST_HOST=true`（Auth.js v5 生产行为，dev 自动信任主机）。
- 本地联调登录态用 `npm run dev`；生产模式 Secure Cookie 在明文 HTTP 下不保留会话。
- `next build` 期间若 dev 服务在跑，可能读到被覆盖的生产产物导致 500；清 `.next` 重启 dev 即可恢复。
- 本地 dev 库残留回归测试账号与评分/举报（4 个非 seed 用户、1 条测试评分、1 条 open 测试举报）；上线重建库或重新 seed 即可清掉，不影响生产。

## 五、远期设想（首版外链阶段不做）
> **2026-12-25 边界更新（见第七节）**：本条“首版不托管安装包、不自动装机”指**第三方收录资源**（仍严格遵守 `VISION.md` 只存外链底线）；站内自有的桥接小助手（SiteLink Assistant）已另建 `/api/assistant-package` 本地下发与 307 外链能力及设备配对机制，不属于第三方资源收录。第三方资源的链式自动装机仍属二期设想。

- **链式一键安装 / 依赖链自动部署**（用户明确坚持）：目标是点"安装"时自动装齐依赖链并放到合适目录。分期：一期仅做详情页依赖项标注 + 官网下载跳转；二期再评估独立桌面下载器/客户端（依赖解析、静默安装、目录放置、签名与回滚，单独安全评估）。首版不托管安装包、不自动装机。
- **收录候选批量录入**：6C 前置清单见 `batch6c-resource-candidates-brief.md`；落库为 pending 候选脚本，6C 上线空库随 seed 携带。
- **收录工具安装门槛标注**：候选按 L0 清单 / L1 直装 / L2 命令安装 / L3 源码·配置 / L4 自托管 分档；条目补下载位、一条命令、前置依赖与教程，详情页做依赖标注 + 官网跳转；首版优先推 L1/L2，L3/L4 标进阶并配教程。档位与降级方案见简报第八节。
- **第三方聚合/搬运站取舍**：ODE 多功能助手（uy5.net）这类网盘搬运盒子不整体导入；其列出的商业付费软件、授权绕过工具、游戏修改器剔除；标免费/开源的小工具需逐个回官方仓库核实后再录。是否把 ODE 本体作为"第三方导航参考"收录，待用户拍板。
  - 二期（需改 schema/迁移）：为 Resource 增加 `installLevel`、`installCommand`、`dependencies` 结构化字段，支持按档位筛选与排序；一期仅写入 description 与现有 URL 字段。

## 六、6C 候选收录核验遗留（2026-12-25 门禁核验记录）
- **门禁现状**：typecheck / lint / format:check / build 均 exit 0；seed 复跑通过内置校验（枚举、URL 安全、编号与 URL 去重、UUID、违禁正则）。本地库 202 条 = 既有 6 + 简报 81 + GitHub 扩充 115；既有 6 条示例保留，计数/收藏/评分字段未被 seed 写入。
- **已抽样联网核实**：11 个个人 Skill 仓库真实存在且根目录有 LICENSE；GH53 协议 MIT 与填写一致；4 条无 LICENSE 仓库（anthropics/skills、ComposioHQ/awesome-claude-skills、travisvn/awesome-claude-skills、Gruntfuggly/todo-tree）licenseType 留空并在 description 注明"商用前向作者确认"，处理谨慎。
- **待上线后批量补核**：
  - 115 条扩充条目未逐条联网复核 LICENSE 细节、Release 资产、最近提交健康度（重点：新建/个人仓库、star 异常仓库）；
  - description 内 npx 安装命令、扩展 ID、商店链接与上游 README/package.json 的逐条准确性；
  - 分类归属偏窄：G18 Activepieces（自动化平台，现归 mcp）、H1 scenario-labs/skills（技能集合，现归 mcp），二期可调整分类；
  - 待补链接：B6 七牛 Conatus 官网/正式名、P3 LobsterAI 公开官网/仓库、5 个自有 Skill 的部署教学、D 类 Linux/C/数据结构/SQL/汇编课程链接。
- **本地库状态说明**：开发库历史上把候选记录审核成 approved（reviewedById 非空）属测试残留；生产 Neon 新库空库重建时，seed 的 create 路径写 `status=pending`、reviewedById 留空，不受本地残留影响。

## 七、6D 下载中心与小助手安全加固同步（2026-12-25）

- **本轮已落地（豆包已独立读码复核）**：
  - 配对码改存 HMAC-SHA256（`lib/downloads/pair-code.ts`，密钥 `PAIR_CODE_HMAC_SECRET` ≥32 字符，无硬编码、无回退明文）；`DownloadPairCode` 主键改为 `codeHash VARCHAR(64)`；迁移 `20261225150747_hash_download_pair_codes` 先 `DELETE` 全部旧明文配对码再改表结构。
  - 签发 `/api/downloads/devices/pair-code`：校验登录、密钥未配返回 503、每用户每分钟限 5 次，明文 `{code, expiresAt}` 仅返回一次（TTL 10 分钟）。
  - 核销 `/api/agent/pair`：Zod 校验 `^\d{6}$`，`updateMany` 原子消费 + 事务内建设备，成功/过期/并发复用返回一次性结果；IP 失败限流 10 次/分钟返回 429。
  - 隐私政策 `app/privacy/page.tsx` 第 10.2 节已同步配对码哈希存储与一次性核销说明。
  - `/api/assistant-package` 200 与 307 响应统一附带 `X-Package-Size-Bytes` / `X-Package-Sha256`，取自 `lib/downloads/assistant-release.ts`。
  - **豆包复核勘误**：WorkBuddy 汇报文字把 `ASSISTANT_PACKAGE_SIZE_BYTES` 写成 `229_032_845`，实际代码文件与本地 zip 实测均为 **`229032737`** 字节（SHA-256 `ed7a9c65...dfd` 一致），代码无需改动。
  - WorkBuddy 汇报四门禁（typecheck / lint:eslint / format:check / build）均 exit 0，真实生产会话 E2E 通过（豆包未复跑 build，避免覆盖 3000 端口正在运行的生产预览 `.next`）。
- **上线阶段六新增前置项（未完成不得开下载中心配对）**：
  - 服务器环境变量必须配置 `PAIR_CODE_HMAC_SECRET`（≥32 字符随机值）与 `DOWNLOAD_SECRET_KEY`（64 位 hex）；生成后填入托管平台密钥管理，不提交 git。密钥轮换会立即使未用配对码失效。
  - 迁移到生产库前确认无正在配对的用户（迁移会清空全部历史配对码，用户需重新生成）。
  - **安装包生产分发（外链已就绪，线上环境变量待填）**：小助手安装包已上传到公开仓 Release：<https://github.com/zedlvz/site-link-assistant/releases/tag/v1.3.4>，公开直链 `https://github.com/zedlvz/site-link-assistant/releases/download/v1.3.4/SiteLinkAssistant-v1.3.4-bridge-win-x64.zip`（已实测匿名 302→200、`Content-Length: 229032737`、Range 请求 206 正常）。本地 `.env` 的 `ASSISTANT_DOWNLOAD_URL` 已填入该直链；**生产托管平台（如 Vercel/Neon 环境变量面板）仍需配置同名 `ASSISTANT_DOWNLOAD_URL`**，否则服务器会回退本机 `DEFAULT_PACKAGE_PATH` 报 503。
  - **包重打包同步规矩**：每次更新小助手 zip 后必须同时更新 `assistant-release.ts` 的文件名、`ASSISTANT_PACKAGE_SIZE_BYTES`（用 `(Get-Item zip).Length` 实测值，别手抄）、`ASSISTANT_PACKAGE_SHA256` 与 `ASSISTANT_PACKAGE_SIZE_LABEL`，新建对应 tag 的 GitHub Release 并同步 `.env` / 线上 `ASSISTANT_DOWNLOAD_URL` 指向的外链目标。
  - 限流共享化（后续扩容时）：当前核销失败计数与签发配额在单进程内存 Map 且采信 `x-forwarded-for` 首段；多实例或裸暴露端口时须改 DB/Redis 共享计数，并由 Nginx `proxy_set_header X-Forwarded-For $remote_addr`（或明确可信代理链）覆写。
  - **小助手公开源码仓库已上线**：<https://github.com/zedlvz/site-link-assistant>（公开，含 6D 桥接修改后的干净 Kotlin/Gradle 源码、LICENSE、README 与 `SHA256SUMS.txt`，不含本机 JDK/Gradle 工具链缓存与编译产物）。本地 `.env` 的 `NEXT_PUBLIC_ASSISTANT_REPO_URL` 已配置为该地址；生产构建环境也需配置同名变量并重新构建（`NEXT_PUBLIC_` 在构建期内联），「我的下载」页“公开源码仓库”链接才会显示。
  - **Git 与 GitHub 同步状态（已打通）**：`resource-hub` 本地已初始化 git（`main` 分支）并推送到公开仓 <https://github.com/zedlvz/resource-hub>，远端已配置 `origin`，本地 git 配置了 `http.sslBackend=schannel`（走通 Steam++ hosts 加速）与 GCM 凭证（已完成 GitHub 官方设备码授权，后续可直接 `git push`）。`.gitignore` 已补充忽略 `/.workbuddy/`、`/review-shots/`、`/brand-preview/` 等目录，`.env` 与本地数据库目录均已排除未上传。小助手源码暂存副本位于 `%TEMP%\site-link-assistant-repo`（可删，后续改动以源工程为准另推）。
