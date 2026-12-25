# 批次 6C 前置 · 收录候选清单定稿（投喂 WorkBuddy · pending 候选脚本）

> 落库方式（已拍板）：**新增一个 pending 候选数据脚本**，新记录状态全部 `pending`，6C 上线 Neon 空库重建时随 seed 一起灌入；不覆盖既有 seed 的 6 条示例。
> 工程目录：`C:\Users\LVZ\WorkBuddy\2026-12-24-17-45-27`
> 合规红线：不收录破解/盗版/侵权/恶意程序/绕过付费（`VISION.md`、`lib/validation.ts`）。

## 〇、录入规则（WorkBuddy 先读）

1. **只填公网官网/仓库/文档**：`isSafeUrl` 只放行 https/http 公网，禁 localhost / 127.0.0.1 / 内网 / 保留 IP。本机地址、本地路径、Key、模型 ID、账号一律不进记录。
2. **每条两段文案**：
   - `tagline`：一句话、最少字数说最精准的用途（见下表"一句话用途"）；
   - `description`：安装/配置要点 + 配套教程；教程优先挂 B 站视频，**没有 B 站就挂官网文档/下载页**，都没有则留官网。
3. **教程配对**：已核 B 站视频见第六节 D1–D6；相关工具条目在 description 引用对应教程编号。其余工具先用官网文档，B 站链接待补，不臆造。
4. **字段对照**：分类 slug / `resourceType` 用既有枚举（`lib/validation.ts`、`prisma/seed.ts`）；标签优先现有 6 个（开源/开发/免费/跨平台/自动化/浏览器）。
5. **不动后端契约**：不改 schema、迁移、`lib`、`app/api` 守卫与状态机；候选脚本只做 `upsert` 写入，不写评分/收藏/浏览量/举报计数，`status=pending`、`reviewedById` 留空。
6. **既有 seed 不重复**：VS Code、Playwright、Model Context Protocol、uBlock Origin 已在库。

---

## 一、A 类 · 收录（12 条）

### 好用软件（category `software`，type `software`）

| # | 名称 | 一句话用途 | 平台/授权 | 官网/仓库 | 安装配置教程 |
| --- | --- | --- | --- | --- | --- |
| A1 | Argus Task Manager | Rust 写的 Windows 任务管理器，原生轻量监控进程与硬件占用 | Windows / AGPL-3.0 开源 | https://argustask.com/ ；https://github.com/Ray-lea/Argus | 官网下载页安装；B 站教程待补 |
| A2 | Lively Wallpaper | 开源动态壁纸，视频/GIF/网页/3D 场景做桌面背景，全屏自动暂停 | Windows / GPL-3.0 开源 | https://github.com/rocksdanister/lively ；https://apps.microsoft.com/detail/9ntm2qc6qws7 | GitHub Releases 或商店安装；B 站教程待补 |
| A3 | Equalizer APO | Windows 系统级音频均衡器，整机所有发声应用可调 | Windows / 开源免费 | https://equalizerapo.sourceforge.io/ | SourceForge 下载安装；Peace 为其界面扩展，另装；B 站教程待补 |
| A4 | Blender | 开源 3D 建模、渲染与动画套件 | Win/macOS/Linux / GPL-3.0 开源 | https://www.blender.org/ （仓库待补） | 官网 Download 按系统取包；B 站教程待补 |
| A5 | Lume Desktop | Windows 桌面美化全家桶：Dock、灵动岛、任务栏、壁纸与组件 | Windows / 授权待核 | https://github.com/HloongDev/Lumedesktop （官网待核） | GitHub Releases 安装；授权核实后补；B 站教程待补 |

### 浏览器插件（category `browser-extensions`，type `plugin`）

| # | 名称 | 一句话用途 | 平台/授权 | 官网 | 安装配置教程 |
| --- | --- | --- | --- | --- | --- |
| A6 | Tampermonkey（油猴） | 浏览器用户脚本管理器，安装运行第三方脚本 | Web / 免费（授权待核） | https://www.tampermonkey.net/ （待核） | 对应浏览器扩展商店安装；B 站教程待补 |

### AI 工具（category `ai-tools`，type `ai_tool`）

| # | 名称 | 一句话用途 | 平台/授权 | 官网 | 安装配置教程 |
| --- | --- | --- | --- | --- | --- |
| A7 | 豆包 | 字节 AI 对话助手 | Web/iOS/Android / 免费商业 | https://www.doubao.com/ （待核） | 网页或应用商店直接用，免安装 |
| A8 | 火山方舟 | 火山引擎大模型 API 服务平台，兼容 OpenAI 接口 | Web / 商业平台 | https://ark.volcengine.com/ | 文档 https://docs.volcengine.com/docs/ark ；开通模型后取 API Key；不录 Key |
| A9 | 智谱 AI 开放平台（GLM） | 智谱大模型 API 开放平台，提供 GLM 系列模型 | Web / 商业（含免费档） | https://open.bigmodel.cn/ | 开放平台注册开通；文档待补；不录 Key |
| A10 | 阿里云百炼 | 阿里云大模型应用开发平台，千问及第三方模型 | Web / 商业（含免费额度） | https://www.aliyun.com/product/bailian | 帮助中心 https://help.aliyun.com/zh/model-studio ；不录 Key |
| A11 | Sculta | Rust 无头 3D 建模引擎，AI Agent 用脚本生成硬表面零件 | Win/macOS/Linux / 开源 Rust | 官网 https://sculta.org/zh/ ；仓库 https://github.com/wrong-nebula/sculta （37.4k，已核） | 官网在线工坊或按仓库说明命令行/MCP 接入；B 站教程待补 |

### 开源项目（category `opensource`，type `opensource`）

| # | 名称 | 一句话用途 | 平台/授权 | 官网 | 安装配置教程 |
| --- | --- | --- | --- | --- | --- |
| A12 | React Bits | 开源 React 动效/交互组件库，本站已按项目令牌改造接入 | Web / MIT | https://reactbits.dev/ | 组件单页 https://www.reactbits.dev/components/spotlight-card ；`npx shadcn@latest add @react-bits/<组件>` |

> 素材库说明：用户所指本地地址 `http://localhost:5173/components/spotlight-card` 是 React Bits 文档站的本地预览，公开来源即 A12 React Bits；localhost 不录入，统一挂 reactbits.dev 公开页。

---

## 二、B 类 · 录用（6 条；B4 Wallpaper Engine 不录）

| # | 名称 | 一句话用途 | 平台/授权 | 链接 | 安装配置教程 |
| --- | --- | --- | --- | --- | --- |
| B1 | GKD | 安卓无障碍自动点击，跳过开屏/弹窗广告 | Android / 开源 | https://github.com/gkd-kit/gkd ；https://gkd.li/ | Releases 装 APK → 开无障碍权限 → 导入订阅规则；B 站教程待补 |
| B2 | ProxyPin | 开源全平台 HTTP(S) 抓包调试工具，支持 VPN 模式与请求重写 | Win/macOS/Linux/Android/iOS / 开源 | https://github.com/wanghongenpin/proxypin | Releases 安装；装 CA 证书后抓包；文档见仓库 README |
| B3 | MT管理器 | 安卓双窗文件管理与 APK 查看工具 | Android / 免费闭源 | https://mt.cc/ | 官网下载页 https://mt.cc/download/ ；只描述文件管理与合法用途 |
| B5 | Lume Desktop | （并入 A5，不重复建条目） | Windows | 见 A5 | 见 A5 |
| B6 | 七牛 Conatus | 免费 AI 模型渠道（产品正式名/官网待核） | Web / 待核 | 待补，核实前留空 | 待核；不录 Key |
| B7 | OpenAI Codex CLI | 开源终端编程 Agent，读项目、改代码、执行命令 | Win/macOS/Linux / 开源 Rust | https://github.com/openai/codex ；https://www.npmjs.com/package/@openai/codex | 前置 Node.js；`npm i -g @openai/codex` 后 `codex` 登录；配套教程 **D1**；本地私有后端配置不录 |

---

## 三、自有 Skill（category `doubao-skills`，type `doubao_skill`，5 个，带部署教学）

> 去重后 5 个（`zero-mistake`、`vision-guard` 为重复副本，不单列）。本地 markdown 规则包，**无公开仓库**：`officialUrl` 留空，部署步骤写进 description；不填本机路径。
> 通用部署：把 skill 文件夹（含 `SKILL.md`）放入 Agent 技能目录（如 `.user_skills/`），重新加载会话后按触发词调用。

| # | Skill 名 | 一句话用途 | 部署要点 |
| --- | --- | --- | --- |
| S1 | ai-era-ci | 把 CI 拆四段：提交前本地检查 → PR 限时限相关测试 → 合并后全量 → 上线后特性开关放量，排队时攒批 | 纯规则包，按通用方式放入技能目录；支持 Python/JS-TS/Go，GitHub Actions 为主、GitLab 可照做 |
| S2 | i-have-adhd | ADHD 友好输出：首句给下一步、步骤编号、复述进度、抑制跑题、给时间估算、去寒暄 | 纯规则包，放入技能目录即可 |
| S3 | no-mistakes | 上线前流水线校验：意图→变基→评审→测试→文档→lint→推送→PR→CI，通过才推目标分支 | 纯规则包部分按通用方式；**额外依赖本机编译的命令行网关**（Go 编译，`no-mistakes axi` 命令族），网关仓库/编译说明待补；只描述自用部署，不公开发布 |
| S4 | vision | 起草并压力测试仓库愿景文档（VISION.md），互动评审迭代到确认 | 纯规则包，放入技能目录即可 |
| S5 | presentation-change-control | 已有演示文稿局部改删重排时，保护页序、关键数字与交付质量的变更控制验收 | 纯规则包，放入技能目录即可 |

---

## 四、私有接入工具（公开本体挂公开链接，私有配置留空）

| # | 名称 | 一句话用途 | 处理 |
| --- | --- | --- | --- |
| P1 | Codex CLI（本地后端接入） | 终端编程 Agent，可接入 OpenAI 兼容后端 | 条目同 B7；后端地址/Key 不录；说明"可接入 OpenAI 兼容后端" |
| P2 | RikkaHub | 安卓多服务商 LLM 聊天客户端，切换多家 AI 服务 | 仓库 https://github.com/rikkahub/rikkahub ；文档 https://www.rikkahub.com.cn/docs/ （官网待核）；自用 Key/Base URL 不录；配置教程见文档 |
| P3 | LobsterAI（有道龙虾） | 本机接入自定义模型的客户端 | 公开官网/仓库未知，**待用户补**；核实前 URL 留空，只写用途 |

---

## 五、站点技术全栈（category `opensource` / `software`，type `opensource`，17 条）

> 取自 `package.json` 实测依赖；官网与协议录入前复核，教程配官网文档（不强行配 B 站）。

| # | 名称 | 一句话用途 | 官网(待核) | 协议(待核) |
| --- | --- | --- | --- | --- |
| T1 | Next.js 15 | React 全栈 Web 框架（App Router） | https://nextjs.org/ | MIT |
| T2 | React 19 | 前端 UI 库 | https://react.dev/ | MIT |
| T3 | TypeScript 5.8 | JavaScript 超集，静态类型 | https://www.typescriptlang.org/ | Apache-2.0 |
| T4 | Tailwind CSS 3.4 | 原子化 CSS 样式框架 | https://tailwindcss.com/ | MIT |
| T5 | shadcn/ui | 可复制源码的 React 组件集 | https://ui.shadcn.com/ | MIT |
| T6 | Radix UI | 无头可访问性组件原语 | https://www.radix-ui.com/ | MIT |
| T7 | Prisma 6.19 | TypeScript ORM | https://www.prisma.io/ | Apache-2.0 |
| T8 | PostgreSQL 16 | 关系型数据库 | https://www.postgresql.org/ | PostgreSQL License |
| T9 | Auth.js（next-auth v5） | Web 认证会话库 | https://authjs.dev/ | ISC/MIT |
| T10 | Zod 3.25 | 前后端共用数据校验库 | https://zod.dev/ | MIT |
| T11 | Nodemailer 8 | Node 邮件发送库 | https://nodemailer.com/ | MIT |
| T12 | Motion 15 | React 动画库 | https://motion.dev/ | MIT |
| T13 | GSAP 3.15 | 专业动效库 | https://gsap.com/ | GreenSock 标准许可 |
| T14 | lucide-react | 开源图标库 | https://lucide.dev/ | ISC |
| T15 | Node.js 22 | JavaScript 服务端运行时 | https://nodejs.org/ | MIT |
| T16 | Go / Rust | 编译型系统语言 | https://go.dev/ · https://www.rust-lang.org/ | BSD / MIT·Apache |
| T17 | 工程工具链 | ESLint / Prettier / PostCSS / Autoprefixer / tsx | 各自官网，录入前补 | 待核 |

---

## 六、教程（category `tutorials`，type `tutorial`，B 站公开视频，已核链接）

| # | 标题 | 一句话侧重 | 链接 | 关联工具 |
| --- | --- | --- | --- | --- |
| D1 | 超越 Claude Code 的编程神器 Codex CLI | Node 环境、CLI 安装命令、登录授权 | https://www.bilibili.com/video/BV1zHHyzaE1p | B7 / P1 |
| D2 | llama.cpp 从安装到四合一接入 | 本地部署、CUDA 环境、模型下载、多客户端接入 | https://www.bilibili.com/video/BV1ZJge6XEgm/ | 本地模型/客户端 |
| D3 | Cherry Studio V2 安装与模型配置（第 1 集） | 客户端安装、模型服务与 Key 配置、首次对话 | https://www.bilibili.com/video/BV1QmhP6yESY/ | AI 客户端 |
| D4 | Cherry Studio + MCP + Ollama 搭自动化智能体 | 客户端 + MCP + 本地模型，自动化任务 | https://www.bilibili.com/video/BV1aKobYDEka/ | MCP / 本地模型 |
| D5 | 本地 AI 代理实战：Hermes Agent + Qwen3.6 + vLLM | 本地模型 + Agent 代理调参实战 | https://www.bilibili.com/video/BV1EApf6RERA/ | 本地 Agent |
| D6 | AI 部署中级篇：大模型 + RAG 知识库 + Agent（合集） | Agent 概念、Autogen Studio、RAG 与部署系列课 | https://www.bilibili.com/cheese/play/ss21863 | Agent 部署 |

> 待补：Linux / C 语言 / 数据结构 / SQL / 8086 汇编课程页链接，未留存准确来源，不凭记忆填。

---

## 七、链式一键自动装机（用户坚持的正式需求 · 分期实现，首版不做）

> 用户目标：点"安装"一个工具时，若依赖另一个工具，自动把依赖链装好并放到电脑合适位置。
> **分期规划（已记入 BACKLOG）**：
> - **一期（当前外链阶段可做）**：详情页标注依赖项（"需先安装 X"），提供 X 官网下载跳转；不自动下载、不自动装机。
> - **二期（远期，另立项目评估）**：独立桌面下载器/客户端，做依赖解析、静默安装与目录放置；需单独安全评估（跨平台安装、系统目录写入、可信签名、回滚）。首版外链导航站不实现自动装机。
> 一期不做任何安装包托管；不把下载链接指向本机或内网。

## 八、GitHub 补充热门候选（2026-12-25 快照，含安装档位）

> 来源：GitHub 仓库搜索按 star 降序，公开仓库、未归档、知名或长期维护项目；星数为当日快照，录入前复核。
> 协议未在搜索结果返回，`licenseType` 录入前读仓库 LICENSE 核定，不臆造；URL 为仓库 `html_url`。
> 已排除：已归档项目、2026 年新建但星数异常偏高、可信度待观察的仓库。

### 安装档位（小白友好度，条目需标注）

| 档位 | 含义 | 小白门槛 | 条目下载/命令位 |
| --- | --- | --- | --- |
| L0 清单/文档 | 无需安装，浏览导航 | 无 | 官网/仓库 README |
| L1 直装 | 官方 Release 二进制 / 应用商店 / 扩展商店，下载即用 | 最低 | Release 页 / 商店页 |
| L2 命令安装 | 一条包管理器命令（winget/scoop/brew/apt/pip/npm/npx/uvx/go install），需对应运行时 | 中 | 包管理器命令 + 运行时官网 |
| L3 源码/配置 | 需 clone 仓库 + 工具链编译，或手动配置脚本/提示符 | 高 | 官方 README + 编译教程 |
| L4 自托管 | 需 Docker/Node/数据库，独立起服务 | 最高 | Docker Compose 文档 + 部署教程 |

> 初判档位依据项目形态；**Release 安装包、支持平台与一条命令，录入前逐仓复核 README/Release 资产**，不臆造。

### 1. 软件 · 终端/CLI 效率（category `software`，type `software`）

| # | 名称 | 一句话用途 | 语言 | Stars | 档位 | 安装位（待核） | 仓库 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| G1 | bat | `cat` 增强，输出语法高亮与行号 | Rust | 61.8k | L1 | Release 二进制 / brew·scoop·winget·cargo | https://github.com/sharkdp/bat |
| G2 | fd | `find` 增强，快速模糊文件名搜索 | Rust | 45.5k | L1 | Release 二进制 / 包管理器 | https://github.com/sharkdp/fd |
| G3 | hyperfine | 命令行程序基准测速工具 | Rust | 29.5k | L1 | Release 二进制 / 包管理器 | https://github.com/sharkdp/hyperfine |
| G4 | fastfetch | 命令行系统信息展示（neofetch 替代） | C | 25.7k | L1 | Release 二进制 / apt·brew·scoop·winget | https://github.com/fastfetch-cli/fastfetch |
| G5 | navi | 交互式命令行速查表，按场景取命令 | Rust | 17.9k | L1/L2 | Release / brew·scoop；cargo install | https://github.com/denisidoro/navi |
| G6 | shell_gpt | 终端 AI 命令助手，可接在线/本地大模型 | Python | 12.3k | L2 | `pip install shell-gpt`（需 Python） | https://github.com/TheR1D/shell_gpt |

### 2. 软件 · 终端模拟器（category `software`，type `software`）

| # | 名称 | 一句话用途 | 语言 | Stars | 档位 | 安装位（待核） | 仓库 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| G7 | Alacritty | GPU 加速、跨平台极简终端 | Rust | 66.6k | L1 | Release 二进制 / 包管理器 | https://github.com/alacritty/alacritty |
| G8 | Ghostty | 原生 UI + GPU 加速跨平台终端 | Zig | 65.4k | L1 | Release 二进制（latest 待核） | https://github.com/ghostty-org/ghostty |
| G9 | WezTerm | Rust 终端模拟器 + 复用器 | Rust | 30.0k | L1 | Release 二进制 / 包管理器 | https://github.com/wezterm/wezterm |
| G10 | Termux | Android 上的 Linux 终端环境 | Java | 67.8k | L1 | F-Droid / Google Play / Release APK | https://github.com/termux/termux-app |

### 3. 软件 · 编辑器/文件管理/提示符（category `software`，type `software`）

| # | 名称 | 一句话用途 | 语言 | Stars | 档位 | 安装位（待核） | 仓库 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| G11 | Lapce | Rust 编写的高性能代码编辑器 | Rust | 39.2k | L1 | Release 二进制（Win/macOS/Linux） | https://github.com/lapce/lapce |
| G12 | RustyFiles | Rust 双窗文件管理器，标签/双栏/预览 | Rust | 20.8k | L1? | Release 未知，新建项目待核 | https://github.com/gelenmedya/rustyfiles |
| G13 | VNote | Markdown/思维导图本地笔记 | C++ | 13.1k | L1 | Release 二进制（Win/Linux） | https://github.com/vnotex/vnote |
| G14 | pure | 简洁快速的 ZSH 命令行提示符 | Shell | 14.4k | L3 | 手动 clone / brew，需 Zsh 环境 | https://github.com/sindresorhus/pure |

### 4. MCP 服务器（category `mcp`，type `mcp`）

| # | 名称 | 一句话用途 | 语言 | Stars | 档位 | 安装位（待核） | 仓库 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| G15 | Playwright MCP | Playwright 官方 MCP 服务器，浏览器自动化接入 Agent | TypeScript | 41.4k | L2 | `npx`/`uvx` 运行（需 Node/uv） | https://github.com/microsoft/playwright-mcp |
| G16 | GitHub MCP Server | GitHub 官方 MCP 服务器，仓库/Issue/PR 接入 Agent | Go | 35.5k | L2/L3 | `go install` 或 Docker（需 Go/Docker） | https://github.com/github/github-mcp-server |
| G17 | FastMCP | Python 极速构建 MCP 服务端/客户端框架 | Python | 29.1k | L2 | `pip install fastmcp`（需 Python） | https://github.com/PrefectHQ/fastmcp |
| G18 | Activepieces | 开源 AI 工作流自动化平台（n8n 替代） | TypeScript | 26.2k | L4 | Docker Compose 自托管 | https://github.com/activepieces/activepieces |

### 5. AI 应用 / 平台（category `ai-tools`，type `ai_tool`；自托管类可标 `opensource`）

| # | 名称 | 一句话用途 | 语言 | Stars | 档位 | 安装位（待核） | 仓库 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| G19 | LibreChat | 开源自托管多模型 AI 聊天平台，支持 Agent/MCP/知识库 | TypeScript | 48.5k | L4 | Docker Compose / Node 自托管 | https://github.com/LibreChat-AI/LibreChat |
| G20 | PrivateGPT | 本地私有 RAG 文档问答与 AI 应用层 | Python | 57.6k | L4 | Docker / Python 自托管 | https://github.com/zylon-ai/private-gpt |

### 6. Agent Skill / 资源清单与市场（category `opensource`，type `opensource`）

| # | 名称 | 一句话用途 | Stars | 档位 | 安装位（待核） | 仓库 |
| --- | --- | --- | --- | --- | --- | --- |
| G21 | Awesome MCP Servers | MCP 服务器精选清单导航 | 99.5k | L0 | 浏览清单，无需安装 | https://github.com/punkpeye/awesome-mcp-servers |
| G22 | Awesome Claude Code | Claude Code 技能/工具/插件精选清单 | 60.7k | L0 | 浏览清单，无需安装 | https://github.com/hesreallyhim/awesome-claude-code |
| G23 | Agents | 多编码 Agent 通用的插件/技能/命令市场 | 44.1k | L2/L3 | 按对应 Agent 方式安装技能 | https://github.com/wshobson/agents |
| G24 | Agentic Awesome Skills | 可复用 Agent Skill 库（Claude Code/Codex/Cursor 等） | 54.9k | L2/L3 | 按对应 Agent 方式安装技能 | https://github.com/sickn33/agentic-awesome-skills |

### 7. 插件 · 浏览器扩展（category `browser-extensions`，type `plugin`）

| # | 名称 | 一句话用途 | 语言 | Stars | 档位 | 安装位（待核） | 仓库 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| G25 | AdGuard Browser Extension | 网页广告与追踪拦截扩展 | TypeScript | 4.6k | L1 | 浏览器扩展商店直装 | https://github.com/AdguardTeam/AdguardBrowserExtension |

### 8. 插件 · IDE 扩展（VS Code，归 `software`，type `plugin`）

| # | 名称 | 一句话用途 | 语言 | Stars | 档位 | 安装位（待核） | 仓库 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| G26 | Prettier VS Code | VS Code 代码格式化扩展 | TypeScript | 5.5k | L1 | VS Code 扩展商店直装 | https://github.com/prettier/prettier-vscode |
| G27 | vscode-drawio | VS Code 内嵌 drawio/diagrams.net 画图表 | TypeScript | 9.5k | L1 | VS Code 扩展商店直装 | https://github.com/hediet/vscode-drawio |
| G28 | REST Client | VS Code 内直接发 REST 接口请求调试 | TypeScript | 6.0k | L1 | VS Code 扩展商店直装 | https://github.com/Huachao/vscode-restclient |

### 9. 抖音 FredTalk 周榜补充候选（H1–H6，2026-11-12 周榜，2026-12-25 复核）

> 来源：抖音 FredTalk《Meta 用了 8 年的设计系统开源了｜GitHub 神级项目 6 个》https://www.iesdouyin.com/share/video/7707268532370771251 ；视频内中文昵称/ASR 已逐条在 GitHub 定位到真实仓库，星数为 2026-12-25 复核值。协议未返回，录入前读仓库 LICENSE 核定；Release 安装包/命令录入前复核。

| # | 名称 | 一句话用途 | 语言 | Stars | 档位 | 分类 / 安装位（待核） | 仓库 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| H1 | scenario-labs/skills | Agent 技能 + MCP，给 agent 出图/视频/音频/3D，可驱动 Blender/Maya/ZBrush/Unreal/Unity；出图走其付费模型 | Python | 6.1k | L3 | `mcp`/`opensource`，技能配置接入对应 Agent，出图付费 | https://github.com/scenario-labs/skills |
| H2 | amical | 本地离线语音输入，按热键说话、文字打进当前任意软件；Whisper/Parakeet，macOS/Windows | TypeScript | 1.8k | L1/L2 | `software`，桌面应用 Release / 安装包待核 | https://github.com/amicalhq/amical |
| H3 | gstack | Garry Tan 的多 Agent 工作流配置包，审查/QA/破坏性命令守卫/带证据 PR，像一个虚拟团队 | TypeScript | 145.7k | L3 | `opensource`，Agent Skill 配置包，clone 后接入编码 Agent | https://github.com/garrytan/gstack |
| H4 | astryx | Meta 开源、可定制且面向 Agent 的设计系统，现成按钮/表格/弹窗等组件拼应用 | TypeScript | 37.3k | L2 | `opensource`，前端组件库，npm 依赖，需 Node/前端工程 | https://github.com/meta/astryx |
| H5 | agent-desktop | 面向 AI Agent 的 computer-use CLI；不截图，直接读无障碍树结构、按编号点按钮再回验 | Rust | 29.5k | L2 | `software`/`mcp`，Release 二进制 / cargo，CLI | https://github.com/vercel-labs/agent-desktop |
| H6 | t3code | 手机或任意电脑远程控制本机编码 Agent（Claude Code/Codex 等），云端终端扫码配对 | TypeScript | 110.8k | L1/L2 | `software`/`ai_tool`，CLI/桌面端 + 移动端，npm/Release 待核 | https://github.com/pingdotgg/t3code |

> 备注：H1 出素材依赖其付费模型，条目需注明"生成素材付费"；H3/H4/H5 均为 Agent/组件/CLI 类，进阶用户向；H2 为桌面语音工具，优先核 Windows Release。

### 10. 安装门槛降级方案（一期外链阶段可落地，不托管安装包）

1. **选品优先级**：首版优先收录 L1/L2；L3/L4 标"进阶/需自备环境"，并配教程，不放在首页推荐前排。
2. **每条目补齐字段**：安装档位标签 + 下载位（Release/商店/包管理器）+ 一条安装命令（若有）+ 前置依赖 + 官方文档 + B 站教程；L4 条目必须附部署教程链接。
3. **依赖标注与跳转**：详情页标"需先装 Node.js / Python / Docker / Zsh"，并把依赖项链到对应官网下载页（不自动下载、不自动装机）。
4. **按小白友好度排序**：列表/筛选可按档位 L0→L4 排，L1 直装工具排前；终端工具、编辑器、浏览器插件分组展示。
5. **教程互链**：D1–D6 B 站部署教程挂到对应 L2/L4 条目；缺教程的 L3/L4 先挂官方 README。
6. **下载只指向官方**：链接一律指向官方 Release / 商店 / 包管理器，本站不托管安装包、不提供镜像。
7. **字段现状约束（6C 不改 schema）**：当前 Resource 模型无"安装档位/安装命令/前置依赖"专用字段，也不允许改 `schema.prisma`/迁移。一期档位、一条命令、依赖项先写进 `description`（标签式短句，如 `[L1 直装] 需 Windows 10+；下载见官方 Release`），Release 链接放 `downloadUrl`、教程放 `docsUrl`；结构化"按档位筛选/排序"留二期再加字段。

> 备注：G12 RustyFiles、G18 Activepieces、G20 PrivateGPT 首次收录前复核最近提交与 Issue 健康度；G23/G24 为第三方技能聚合市场，描述注明"技能集合，安装前自行审核"。

## 九、明确不收录（违规红线）

- Cheat Engine 及游戏内存/数值修改；改钱、改好感度等作弊场景。
- 盗版游戏与破解：《TOGETHER BnB》《荒野大镖客2》《影之刃零》及 crack/keygen/warez/绕过付费/破解补丁。
- 去付费、去授权、破解校验的工具或教程；未公开的内部配置。

## 十、待用户补齐

1. P3 LobsterAI 公开官网/仓库。
2. B6 七牛 Conatus 正式产品名与官网。
3. S3 no-mistakes 网关公开仓库/编译说明。
4. 各工具 B 站教程缺口（上表标"待补"）是否本期补，还是先挂官网。
5. GitHub 补充候选（G1–G28）：录入前逐仓读 LICENSE 核定协议、复核最近提交与 Issue 健康度；G12/G23/G24 备注第三方集合需自审；Release 安装包/支持平台/一条命令按第八节档位表逐仓复核。
6. 抖音周榜候选（H1–H6）：录入前逐仓读 LICENSE 核定协议；H2 核 Windows Release，H4/H5/H6 核 npm 包或 Release 二进制；H1 注明素材生成付费。
7. D 类 Linux/C/数据结构/SQL/汇编课程链接是否本期补。

## 十一、ODE 第三方工具包（uy5.net）处理结论

> 来源：本机目录 `D:\LVZEST\ODE`，对应应用「ODE 多功能助手」v1.7.1（Electron + Vue），公开官网 https://www.uy5.net/ （站内名"克隆窝"）。

### 定性

- ODE 是**第三方软件/游戏资源导航与网盘搬运盒子**，条目由后端动态拉取，本地安装包内不含完整软件清单；其内嵌 `aiReaderContext` 明确要求不得反编译/扒包仿制，故**不解析其私有清单作为收录依据**。
- 站内条目分两类：商业付费软件网盘搬运、绕过授权/游戏修改工具（本站红线）；少量标免费/开源的小工具（需回官方核实）。

### 处理规则（WorkBuddy 照此执行）

1. **不整体导入** ODE 列出的任何条目；不挂 ODE 站内链接、不挂网盘/百度网盘链接作为下载位。
2. **红线剔除，一律不录**：
   - Adobe 授权/弹窗绕过工具、"奇迹版/破解版"商业软件（Photoshop、3DS Max、Advanced SystemCare PRO、IDM、万兴系列等付费软件搬运）；
   - WeMod 等游戏修改器/作弊工具；
   - 任何 keygen、激活补丁、去授权校验内容。
3. **开源/免费候选另走核实流程**：ODE 列表里标"免费/开源"的小工具（如 MarkText、IOPaint、PixWit、Pulse、GrClean、Visual Enhancer、DLSS Swapper 等），须先由我方回到**官方官网或开源仓库**核实存在性、协议与公开链接，再按既有 A/G 类流程补进 pending 脚本；未核实前不建条目。
4. **ODE 本体默认不收录**：第三方聚合搬运站，不符合本站"官方/开源"定位；是否作为一条"第三方导航参考"收录，待用户拍板。
