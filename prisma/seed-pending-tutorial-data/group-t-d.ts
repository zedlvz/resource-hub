import type { StepGuide } from "./shared";

export const GROUP_TD: StepGuide[] = [
  {
    code: "0025",
    no: "T1",
    prep: ["已安装 Node.js（建议 20.9+ 或 22 LTS，Next.js 15 要求 Node 20.9 及以上）。"],
    install: [
      "新建项目推荐直接用脚手架：npx create-next-app@15 my-app ，按提示选择 TypeScript 与 Tailwind。",
      "已有 React 工程手动安装：npm install next@15 react@19 react-dom@19 。",
      "进入项目目录运行开发服务器：npm run dev ，按终端提示在浏览器打开本地开发地址。",
    ],
    config: [
      "熟悉 App Router 目录：app/layout.tsx 为根布局，app/page.tsx 为首页，子文件夹即路由段。",
      "新增动态路由可创建 app/resources/[id]/page.tsx，通过 params 读取路径参数。",
      '区分服务端组件与客户端组件：需要 useState / onClick 的文件顶部加 "use client"。',
      "生产部署前执行 npm run build 检查类型与构建结果，再用 npm run start 启动。",
    ],
    note: "协议 MIT；Next.js 15 默认参数类型（如 params / searchParams）为异步 Promise，编写页面时注意 await。",
  },
  {
    code: "0026",
    no: "T2",
    prep: ["已安装 Node.js 与前端构建工具（Vite、Next.js 或其他支持 React 的工程）。"],
    install: [
      "在项目目录执行：npm install react react-dom",
      "确认 package.json 中 react 与 react-dom 版本一致（同为 19.x）。",
    ],
    config: [
      "在入口文件用 createRoot 挂载根组件，或直接使用框架默认入口。",
      "用函数组件 + Hooks（useState、useEffect、useActionState）组织界面状态。",
      "升级 React 18 旧项目时先跑官方 codemod 工具处理废弃 API（如旧版字符串 ref），再逐个检查表单与 ref 逻辑。",
    ],
    note: "协议 MIT；官方参考文档入口见上方「文档」按钮。",
  },
  {
    code: "0027",
    no: "T3",
    prep: ["已安装 Node.js 与 npm/pnpm 等包管理器。"],
    install: [
      "作为开发依赖安装固定次版本：npm install -D typescript@5.8",
      "在项目根目录生成 tsconfig.json：npx tsc --init",
    ],
    config: [
      "在 tsconfig.json 中开启 strict: true，并将 target 与 moduleResolution 设为与项目框架匹配的值。",
      "源码文件改用 .ts 或 .tsx 后缀，先为核心数据结构与函数参数补类型标注。",
      "终端执行 npx tsc --noEmit 只做类型检查不产出文件（适合接入 CI 检查脚本）。",
    ],
    note: "协议 Apache-2.0；前端框架（如 Next.js/Vite）一般自带 TS 集成，升级 TS 版本后跑一遍构建验证兼容性。",
  },
  {
    code: "0028",
    no: "T4",
    prep: [
      "已有 Node.js 与 PostCSS 构建链（Vite、Webpack 或 Next.js 等）。",
      "本条对应 3.4 版本写法；若使用 Tailwind CSS v4 全新工程，请改按 v4 官方文档安装 @tailwindcss/postcss。",
    ],
    install: [
      "安装 3.4 版本与 PostCSS 依赖：npm install -D tailwindcss@^3.4 postcss autoprefixer",
      "生成配置文件：npx tailwindcss init -p （会同时生成 tailwind.config.js 与 postcss.config.js）。",
      "在全局 CSS 文件（如 app/globals.css）顶部加入三行指令：@tailwind base; @tailwind components; @tailwind utilities;",
    ],
    config: [
      '在 tailwind.config.js 的 content 数组里正确填写页面与组件路径，例如 "./src/**/*.{ts,tsx}"。',
      "在组件 className 中直接使用原子类，如 flex items-center justify-between rounded-lg p-4。",
      "需要自定义主题色或断点时修改 tailwind.config.js 的 theme.extend，不必手写大段原生 CSS。",
    ],
    note: "协议 MIT；生产构建会自动剔除未使用的样式，避免在运行时拼接动态类名（如 `bg-${color}-500`）导致样式被裁剪。",
  },
  {
    code: "0029",
    no: "T5",
    prep: ["已有 React 工程、Tailwind CSS 与 path alias（tsconfig.json 中的 @/* 别名）配置。"],
    install: [
      "在工程根目录执行初始化：npx shadcn@latest init",
      "按交互提示选择基础色、CSS 变量模式与组件存放目录（生成 components.json）。",
      "按需添加单个组件，例如：npx shadcn@latest add button dialog form",
    ],
    config: [
      "打开 components/ui 目录查看生成的源码：组件直接属于项目源码，可自行修改样式而不怕覆盖包升级。",
      '在业务页面按需导入：import { Button } from "@/components/ui/button" 。',
      "如需深色模式或品牌主题，优先改 globals.css 中的颜色令牌变量，统一联动全站组件。",
    ],
    note: "协议 MIT；shadcn/ui 是源码分发模式，add 已存在的同名组件时确认覆盖提示以免冲掉本地修改。",
  },
  {
    code: "0030",
    no: "T6",
    prep: ["已有 React 工程；Radix UI 是「无头（Headless）」原语库，本身不带视觉样式。"],
    install: [
      "按需安装具体原语包（不要装错成其他组件库），例如对话框：npm install @radix-ui/react-dialog",
      "其他常用包同理按需安装：npm install @radix-ui/react-dropdown-menu @radix-ui/react-tabs @radix-ui/react-select",
    ],
    config: [
      "用组合式 API 拼装结构，如 Dialog.Root → Dialog.Trigger → Dialog.Portal → Dialog.Content。",
      "用 className 给各子部件加样式（配合 Tailwind），通过 data-state 属性控制打开/关闭态动画与样式。",
      "直接在弹窗或下拉菜单中测试键盘 Tab 焦点循环与 Esc 关闭，这些都是 Radix 内置的无障碍能力。",
    ],
    note: "协议 MIT；Radix 原语负责交互与无障碍行为，视觉一致性需要项目自行定义样式规范。",
  },
  {
    code: "0031",
    no: "T7",
    prep: [
      "已安装 Node.js，并有一个正在运行的数据库实例（如 PostgreSQL）及可连接账号。",
      "提前拿到数据库连接串格式（用户名、密码、主机、端口、库名），准备写入环境变量。",
    ],
    install: [
      "安装 CLI 与客户端：npm install -D prisma 和 npm install @prisma/client",
      "初始化目录与 .env：npx prisma init （生成 prisma/schema.prisma 与 .env 模板）。",
      "在 .env 中配置 DATABASE_URL（注意：密码含特殊字符需 URL 编码）。",
    ],
    config: [
      "在 schema.prisma 中编写 model 数据模型，完成后执行 npx prisma migrate dev --name init 生成并应用迁移。",
      "代码变更模型后执行 npx prisma generate 更新 TypeScript 客户端类型（通常 migrate dev 会自动执行）。",
      "开发期可视化查看数据可运行 npx prisma studio 。",
    ],
    note: "协议 Apache-2.0；.env 含数据库密码，务必加入 .gitignore 绝不提交公开仓库。",
  },
  {
    code: "0032",
    no: "T8",
    prep: ["支持 Windows / macOS / Linux；规划好数据库监听端口（默认 5432）与超级用户密码。"],
    install: [
      "Windows / macOS：从官网下载页 https://www.postgresql.org/download/ 获取安装包并按向导安装（牢记 postgres 超级用户密码）。",
      "macOS 也可用 Homebrew 安装对应主版本；Linux（Ubuntu/Debian）按官方 APT 仓库文档安装 postgresql 包。",
      "安装完成后确认系统服务 postgresql 已启动。",
    ],
    config: [
      "使用自带命令行客户端连接并执行初始化 SQL：CREATE USER 应用账号、CREATE DATABASE 业务库、GRANT 权限。",
      "用 psql 执行 \\l 查看数据库列表，确认新库已创建。",
      "开发环境在应用侧用连接串指向该库（连接凭据写入本地环境变量，不录入本站）。",
      "生产环境需额外配置 pg_hba.conf 访问来源限制与 SSL 连接，不建议直接对公网开放 5432。",
    ],
    note: "协议 PostgreSQL License（类 MIT 宽松协议）；默认超级用户权限极高，业务程序日常运行请使用低权限业务账号。",
  },
  {
    code: "0033",
    no: "T9",
    prep: ["已有 Next.js（App Router）项目，Node.js 环境可用。"],
    install: [
      "v5 当前以 beta 标签分发，安装命令：npm install next-auth@beta",
      "若配合数据库适配器（如 Prisma Adapter）使用，同步安装对应 @auth/*-adapter 包。",
    ],
    config: [
      "在根目录创建 auth.ts（或按文档组织配置文件），导出 handlers、auth、signIn、signOut，并配置 Providers（如 GitHub、Credentials 等）。",
      "在环境变量文件设置 AUTH_SECRET（可用 openssl rand -base64 32 生成随机串）与 OAuth 提供商回调地址。",
      "创建路由处理器 app/api/auth/[...nextauth]/route.ts 重新导出 handlers 的 GET 与 POST。",
      "页面内用服务端组件调用 await auth() 判断登录态，或引用封装的登录/登出服务端动作。",
    ],
    note: "协议 ISC/MIT；AUTH_SECRET 等密钥只在服务端环境变量中配置，严禁加 NEXT_PUBLIC_ 前缀暴露给浏览器。",
  },
  {
    code: "0034",
    no: "T10",
    prep: ["已有 Node.js / TypeScript 或 JavaScript 项目。"],
    install: ["在项目根目录执行：npm install zod"],
    config: [
      "定义 Schema 示例：const UserSchema = z.object({ name: z.string().min(1), age: z.number().int().positive() });",
      "解析外部输入时用 schema.safeParse(data)：成功取 result.data，失败遍历 result.error.issues 展示给用户。",
      "通过 z.infer<typeof UserSchema> 直接推导 TypeScript 类型，避免手写类型与校验规则两处不同步。",
      "表单/接口层统一在入口处执行 safeParse，数据库入库前再做一次关键字段校验更稳妥。",
    ],
    note: "协议 MIT；zod.parse() 失败会直接抛异常，API 路由里请优先用 safeParse 以便返回友好的错误信息。",
  },
  {
    code: "0035",
    no: "T11",
    prep: [
      "已安装 Node.js；拥有一个可用的 SMTP 邮箱服务账号（企业邮箱、自建邮件服务或第三方发信平台）。",
      "获取 SMTP 服务器地址、端口、加密方式（SSL/TLS 或 STARTTLS）以及发信专用授权码（不是邮箱登录密码）。",
    ],
    install: ["在服务端项目目录执行：npm install nodemailer"],
    config: [
      "创建 transporter：配置 host、port、secure（端口 465 为 true）与 auth 凭据。",
      "发送测试邮件：调用 transporter.sendMail({ from, to, subject, text })，确认收件箱收到。",
      "生产环境建议用 Promise 包装的 sendMail 并加超时与重试，大并发场景配合队列发送避免阻塞请求。",
    ],
    note: "协议 MIT；SMTP 密码/授权码只放在服务端环境变量中，严禁在浏览器前端代码里直接调用 SMTP 发信。",
  },
  {
    code: "0036",
    no: "T12",
    prep: ["已有 React 工程（React 18 或 19 均可）；Motion 即原 Framer Motion 演进后的独立包。"],
    install: [
      "安装命令：npm install motion",
      '注意导入路径从旧的 framer-motion 变为：import { motion } from "motion/react"',
    ],
    config: [
      "基础入场/退出：给元素换成 <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.2 }} />。",
      "条件渲染组件配合 <AnimatePresence> 包裹，可实现退出离场动画。",
      "列表重排动画给子项加 layout 属性并设置稳定唯一的 key。",
      "交互可访问性：遵循用户系统「减少动态效果」偏好（Motion 提供 useReducedMotion Hook 或 MotionConfig 配置）。",
    ],
    note: "协议 MIT；注意辨别旧教程中的 framer-motion 导入路径与 motion 新包路径差异（API 基本一致）。",
  },
  {
    code: "0037",
    no: "T13",
    prep: ["已有前端工程（原生 HTML/JS、React、Vue 等框架均可使用）。"],
    install: [
      "安装核心库：npm install gsap",
      "若在项目中使用 ScrollTrigger 等官方插件，安装后需手动注册插件。",
    ],
    config: [
      '基础用法示例：gsap.to(".box", { x: 100, duration: 0.3, ease: "power2.out" })，可直接传入选择器或元素引用。',
      "复杂连续动画用 gsap.timeline() 编排多个步骤，比嵌套回调更清晰可控。",
      "在 React 组件中结合 useLayoutEffect 与 gsap.context() 做动画作用域管理，组件卸载时执行 ctx.revert() 清理。",
      "监听 prefers-reduced-motion，为开启减动效的用户提供静态或无位移替代效果。",
    ],
    note: "许可为 GreenSock 标准许可（已核非传统 OSI 开源许可，商用/特定 SaaS 场景前请查阅 gsap.com 官网当前许可条款）。",
  },
  {
    code: "0038",
    no: "T14",
    prep: ["已有 React 工程。"],
    install: ["安装命令：npm install lucide-react"],
    config: [
      '按需具名导入图标组件（支持构建工具摇树优化，不会打包全量图标），例如：import { Search, Settings } from "lucide-react"',
      '通过 size={18}、strokeWidth={1.5}、className="text-primary" 等属性统一调整尺寸、线宽与颜色。',
      "图标按钮若只有图形没有文字，记得在外层 button 上补 aria-label 以便屏幕阅读器识别。",
    ],
    note: "协议 ISC；保持同一页面图标线宽与尺寸体系一致，视觉更整齐。",
  },
  {
    code: "0039",
    no: "T15",
    prep: ["支持 Windows / macOS / Linux；本机若装过旧版 Node，确认环境变量 PATH 指向新版本。"],
    install: [
      "从官网 https://nodejs.org/en/download 下载 22 LTS 安装包（Windows 选 .msi，macOS 可选 .pkg 或 Homebrew）。",
      "Windows 安装时保持默认勾选「Add to PATH」，如需自动安装 C++ 编译工具（部分原生 npm 模块需要）可勾选对应选项。",
      "安装完成后重新打开一个终端窗口，执行 node -v 与 npm -v 验证版本输出。",
    ],
    config: [
      "配置包镜像加速（如国内网络拉取慢可按团队规范设置 registry），再运行 npm install 验证依赖安装。",
      "善用 Node 22 自带的核心模块（node:fs、node:path、node:test 测试运行器），减少不必要的外部依赖。",
    ],
    note: "协议 MIT；Node 22 自带实验性内置测试与运行能力，团队项目建议锁定 engines.node 版本避免多人环境不一致。",
  },
  {
    code: "0040",
    no: "T16",
    prep: [
      "本条为双语言合并条目（Go 与 Rust）；支持 Windows / macOS / Linux，按你实际学习的语言选一套安装即可。",
    ],
    install: [
      "Go 路线：从 https://go.dev/dl/ 下载对应系统安装包（Windows msi / macOS pkg / Linux 压缩包），安装时自动配置 GOROOT 与 PATH。",
      "验证 Go：新开终端执行 go version ，并查看环境执行 go env 。",
      "Rust 路线：使用官方 rustup 安装器——Windows 从 https://www.rust-lang.org/tools/install 下载 rustup-init.exe 运行，macOS/Linux 按 rustup 官网命令安装。",
      "验证 Rust：重启终端执行 rustc --version 与 cargo --version 。",
    ],
    config: [
      "Go 上手：执行 go mod init example.com/hello 初始化模块，编写 main.go 后用 go run . 运行、go build 编译单文件二进制。",
      "Rust 上手：执行 cargo new hello_rust 创建项目，进入目录后 cargo run 运行、release 构建加 --release。",
      "工具链增强：Rust 安装 rustfmt 与 clippy（rustup component add rustfmt clippy）；Go 自带 gofmt 与 go vet。",
    ],
    note: "协议分别为 BSD（Go）与 MIT / Apache-2.0 双许可（Rust）。本条上方「教程」按钮若挂有视频，为 Go 语言教程；Rust 系统学习请配合 https://www.rust-lang.org/ 官方文档。",
  },
  {
    code: "0041",
    no: "T17",
    prep: ["已安装 Node.js 18.18+ 或 20+（新版 ESLint 对 Node 最低版本有要求）。"],
    install: [
      "一次性安装组合工具链：npm install -D eslint prettier postcss autoprefixer tsx",
      "生成 ESLint 配置（扁平配置 eslint.config.mjs 为现行标准）：npx eslint --init",
    ],
    config: [
      '在 package.json 的 scripts 中加入统一检查命令，例如："lint": "eslint ."、"format": "prettier --write ."、"format:check": "prettier --check ."、"typecheck": "tsc --noEmit"。',
      "TypeScript 项目建议额外安装 typescript-eslint 插件以开启 TS 规则支持。",
      "直接运行单文件 TS 脚本可用 npx tsx path/to/script.ts ，免去先编译成 JS 的步骤。",
      "Autoprefixer 一般配合 PostCSS 配置使用（postcss.config.js 中 plugins 数组加入 tailwindcss 与 autoprefixer）。",
    ],
    note: "组合条目涉及多个独立工具包，协议未统一填写单一值（标 null）；ESLint 官网 https://eslint.org/ ，Prettier 官网 https://prettier.io/ 。",
  },
  {
    code: "0042",
    no: "D1",
    isCourse: true,
    prep: ["具备一台可上网电脑；如果计划跟着视频实操，提前了解一点终端命令基础（cd、npm 等）。"],
    install: [
      "点击本条上方「教程」按钮跳转 B 站视频页，先完整观看前 10 分钟了解整体流程再动手。",
      "按视频讲解顺序准备 Node.js 运行环境并检查 node -v 。",
      "跟练执行 Codex CLI 全局安装命令，注意核对 npm 包名为官方 @openai/codex。",
    ],
    config: [
      "按视频演示完成首次启动与账号登录授权。",
      "在自己不重要的练习目录中运行 codex，尝试让它读取一个文件并给出修改建议。",
      "对照本站 OpenAI Codex CLI（B7）条目中的安装要点检查版本差异，遇到界面变化以官方文档为准。",
    ],
    note: "B 站公开视频；已关联工具条目 B7（OpenAI Codex CLI，含合并的 P1）并互链。",
    ref: "站内配套工具：B7 OpenAI Codex CLI（已双向挂接）。",
  },
  {
    code: "0043",
    no: "D2",
    isCourse: true,
    prep: [
      "准备有一台显存足够的电脑（纯 CPU 推理也可运行小模型但速度较慢；视频涉及 CUDA 加速部分需 NVIDIA 显卡及匹配的驱动/CUDA 环境）。",
      "预留模型权重下载的磁盘空间（模型文件通常数 GB 到数十 GB）。",
    ],
    install: [
      "点击上方「教程」按钮打开 B 站视频，先确认视频演示的操作系统与你本机是否一致。",
      "按视频步骤获取 llama.cpp 对应平台编译好的 Release 二进制包（或在有 C++ 编译环境时从源码编译）。",
      "按视频指引下载 GGUF 格式的模型权重文件，放到固定模型目录中。",
    ],
    config: [
      "先用单条命令启动本地推理或对话测试，确认终端输出正常、无显存溢出（OOM）。",
      "启动本地服务接口后，按视频「四合一接入」部分分别配置多个客户端（客户端模型地址填本地推理服务接口地址）。",
      "若客户端连不上，按顺序排查：推理进程是否存活、监听端口是否一致、客户端接口路径是否正确。",
    ],
    note: "B 站公开视频；本地部署需注意模型权重本身的许可协议（不同模型权重许可不同，商用前请核对模型页说明）。",
  },
  {
    code: "0044",
    no: "D3",
    isCourse: true,
    prep: [
      "一台 Windows 或 macOS 电脑，预留客户端安装空间。",
      "准备一个模型服务商账号与 API Key（或本地已运行的兼容推理服务），密钥自行保管。",
    ],
    install: [
      "点击上方「教程」按钮观看视频前半部分，跟随演示下载 Cherry Studio 安装包。",
      "运行安装包完成安装并打开客户端。",
    ],
    config: [
      "按视频演示进入模型服务设置页，选择服务商并填入 API Key（或在本地客户端内填写接口地址）。",
      "保存后点击「检查 / 连通测试」按钮（若当前版本提供），确认密钥与网络正常。",
      "新建一个对话助手，选择刚配置好的模型发第一条测试消息，跑通首次对话闭环。",
    ],
    note: "B 站公开视频；视频录制基于特定版本界面，若与你下载的最新版本菜单位置略有差异，以「模型服务」相关设置项为准。",
  },
  {
    code: "0045",
    no: "D4",
    isCourse: true,
    prep: [
      "已安装 Cherry Studio 客户端（可先参考站内 D3 教程完成基础模型接入）。",
      "本机已安装 Ollama（用于跑本地模型）并拉取至少一个模型，预留磁盘与显存资源。",
    ],
    install: [
      "点击上方「教程」按钮观看视频，按演示确认本地 Ollama 服务已正常运行（可先用命令行发送一条测试对话）。",
      "按视频步骤在 Cherry Studio 中添加 Ollama 本地模型源。",
      "按演示进入 MCP 配置入口，添加一个示例 MCP 服务器并确认状态为已连接。",
    ],
    config: [
      "新建智能体（助手），绑定刚才接入的本地模型与开启的 MCP 工具。",
      "发送一个明确需要调用外部工具才能完成的任务指令，观察智能体是否会触发工具调用并返回结果。",
      "若工具未触发，检查 MCP 配置 JSON 格式、命令行依赖（如 Node 或 uv 环境）以及当前模型是否支持工具调用。",
    ],
    note: "B 站公开视频；本地模型跑复杂 Agent 工具调用对模型能力要求较高，效果不佳时可更换更强的支持 Tool Use 模型。",
  },
  {
    code: "0046",
    no: "D5",
    isCourse: true,
    prep: [
      "进阶教程（L0 观看免费，但实操需自备算力）：建议熟悉 Linux 基础命令与 GPU 显存概念。",
      "实操 vLLM 推理通常需要 NVIDIA 显卡与足够显存（大参数模型建议多卡或大显存专业卡）；没有显卡的读者可先当原理课观看。",
    ],
    install: [
      "点击上方「教程」按钮观看 B 站视频，先梳理 Hermes Agent、开源大模型与 vLLM 三者的角色分工。",
      "按视频讲解在 Linux 环境准备 Python 推理环境与 vLLM，并按演示拉取模型权重。",
      "按视频启动 vLLM 推理服务端点，确认服务能正常接收推理请求。",
    ],
    config: [
      "按视频演示把 Hermes Agent 的模型接口指向本地 vLLM 服务。",
      "跟随视频调整采样与代理参数（如温度、上下文长度、并发限制等），观察响应速度与生成质量的平衡。",
      "整理出一套稳定可用的启动脚本与参数组合，方便下次一键拉起服务。",
    ],
    note: "B 站公开视频；实操涉及较大显存与电费开销，建议按小时租用云 GPU 验证后再决定是否自购硬件。",
  },
  {
    code: "0047",
    no: "D6",
    isCourse: true,
    prep: [
      "本条为 B 站课堂付费课程合集，请先在课程页阅读详细目录、试看集与退费/有效期规则，确认符合需求后再决定是否付费。",
      "具备 Python 基础语法知识会更容易跟上后续 RAG 与 Agent 章节。",
    ],
    install: [
      "点击上方「教程」按钮打开 B 站课程页 ss21863，先观看免费试看部分（如有）评估讲师语速与内容深度。",
      "确认购买后，在 B 站「我的课程 / 已购课程」中按合集顺序学习。",
    ],
    config: [
      "建议学习路线：先理解 Agent 概念与框架基础，再跟练 Autogen Studio 多智能体搭建，最后进入 RAG 知识库与部署章节。",
      "每学完一个模块，用自己的工作场景做一次小实验，避免只看不动手。",
      "部署相关代码与第三方 API 密钥务必保存在本地私密配置文件中。",
    ],
    note: "B 站课程合集页；具体观看权益、章节更新进度与收费规则以 B 站课程页说明为准。",
  },
];
