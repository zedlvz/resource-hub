import type { StepGuide } from "./shared";

export const GROUP_G: StepGuide[] = [
  {
    code: "0048",
    no: "G1",
    prep: [
      "支持 Windows / macOS / Linux；纯命令行运行，无需编译环境（若用 cargo 安装则需 Rust 工具链）。",
    ],
    install: [
      "Windows 推荐 winget：winget install sharkdp.bat",
      "macOS / Linux（Homebrew）：brew install bat",
      "Windows 也可用 Scoop：scoop install bat ；Rust 环境可执行 cargo install --locked bat",
      "安装后新开终端执行 bat --version 验证（部分 Debian/Ubuntu 仓库包名为 bat，但二进制名为 batcat）。",
    ],
    config: [
      "基本用法：bat README.md （自动语法高亮、行号与 Git 变更标记）。",
      "只显示纯文本不带装饰（管道处理用）：bat --plain README.md 。",
      "遇到提示输入分页时按 q 退出；在脚本或管道中 bat 默认自动关闭分页与配色。",
      "若 Debian/Ubuntu 上提示 bat: command not found，可执行 alias bat='batcat' 写入 shell 配置解决名称冲突。",
    ],
    note: "协议 Apache-2.0；配置主题与缩进规则可在 bat --config-file 指向的配置文件中设置。",
  },
  {
    code: "0049",
    no: "G2",
    prep: ["支持 Windows / macOS / Linux；命令行工具。"],
    install: [
      "Windows（winget）：winget install sharkdp.fd",
      "Windows（Scoop）：scoop install fd ；macOS / Linux：brew install fd",
      "Debian / Ubuntu：apt install fd-find （注意此渠道二进制名为 fdfind）；Rust 环境可用 cargo install fd-find",
      "README 特别提示：通过 Scoop / Chocolatey / Winget 安装后请重新打开一个终端窗口，确保 PATH 中的 shim 生效。",
    ],
    config: [
      "基本查找：fd 关键字 （默认忽略 .gitignore 中的文件与隐藏目录，速度快且结果干净）。",
      "查找隐藏文件需加参数：fd --hidden 关键字 ；按扩展名过滤：fd -e ts 。",
      "配合其他命令执行：fd -e jpg -x echo （把 -x 后的命令作用于每个匹配文件）。",
      "若 Debian/Ubuntu 下命令为 fdfind，可在 shell 配置中加 alias fd='fdfind'。",
    ],
    note: "协议 Apache-2.0；执行批量修改类 -x 命令前，先用不带修改动作的回显确认匹配文件列表。",
  },
  {
    code: "0050",
    no: "G3",
    prep: [
      "支持 Windows / macOS / Linux；用于精确测量命令行程序运行耗时，最好在电源接通且机器空闲时跑测试。",
    ],
    install: [
      "Windows（winget）：winget install hyperfine",
      "macOS / Linux：brew install hyperfine ；Debian/Ubuntu 可用 apt install hyperfine",
      "Scoop / Cargo：scoop install hyperfine 或 cargo install --locked hyperfine",
    ],
    config: [
      "对比两个命令耗时：hyperfine 'command_a' 'command_b' （自动输出均值、标准差与相对倍数）。",
      "排除冷启动缓存影响：加预热参数，例如 hyperfine --warmup 3 --runs 20 '你的命令' 。",
      "导出报告用于记录：加 --export-json result.json 将结果保存为 JSON 文件。",
    ],
    note: "协议 Apache-2.0；对比不同命令时请确保它们处理完全相同的输入规模与输出量，否则基准数据无参考意义。",
  },
  {
    code: "0051",
    no: "G4",
    prep: [
      "支持 Windows / macOS / Linux；适合终端启动脚本展示系统信息（Neofetch 已停止维护后的主流替代）。",
    ],
    install: [
      "Windows：winget install fastfetch 或 scoop install fastfetch",
      "macOS：brew install fastfetch ；Linux（Ubuntu 25.04+ / Debian 13+）：apt install fastfetch",
      "也可从 GitHub Releases 下载对应平台压缩包解压直接运行。",
    ],
    config: [
      "终端直接运行 fastfetch 查看默认系统概览与 Logo。",
      "只显示某几项模块可用模块参数筛选，或执行 fastfetch --help 查看内置模块名。",
      "想要自定义排版/Logo：生成配置文件后修改 JSONC 配置（命令 fastfetch --gen-config 生成默认配置）。",
      "若希望每次打开终端自动显示，把 fastfetch 命令追加到你的 shell 启动脚本（如 ~/.zshrc）末尾。",
    ],
    note: "协议 MIT；生成/编辑配置时保持 JSONC 注释与逗号格式合法。",
  },
  {
    code: "0052",
    no: "G5",
    prep: ["支持 Windows / macOS / Linux；终端交互式工具，内置常用命令速查表（cheatsheets）。"],
    install: [
      "macOS / Linux 官方推荐方式：brew install navi",
      "Windows 与其他系统：从 GitHub Releases 下载对应平台压缩包（已核 Windows/Linux 压缩包），解压后将可执行文件目录加入 PATH。",
      "新开终端执行 navi --version 验证安装成功。",
    ],
    config: [
      "直接运行 navi 进入交互界面，输入关键字（如 git log）过滤命令模板。",
      "选中带占位变量的模板后，navi 会依次提示你填入参数值（如分支名、文件名）再拼出完整命令。",
      "也可执行 navi fn welcome 等内置函数查看演示；若想绑定快捷键或自定义个人命令库，参考仓库 docs 目录中的 widgets 与 cheatsheet 语法文档。",
    ],
    note: "协议 Apache-2.0；执行由模板拼接出的破坏性命令（如 rm、git reset）前务必看清最终拼出的完整命令再回车。",
  },
  {
    code: "0053",
    no: "G6",
    prep: [
      "已安装 Python 3.9+（含 pip）；准备模型服务 API Key，或本机已部署 Ollama 等本地模型服务。",
    ],
    install: [
      "执行安装命令：pip install shell-gpt （推荐使用 pipx install shell-gpt 隔离环境更佳）。",
      "安装后执行 sgpt --version 验证命令是否可用。",
    ],
    config: [
      '首次运行 sgpt "用一句话介绍你自己" 时会提示输入 API Key，输入后保存在本地 ~/.config/shell_gpt/.sgptrc 文件中。',
      '生成 shell 命令使用 --shell 参数：sgpt --shell "找出当前目录下所有 json 文件" ，输出后按 E 执行、D 解释、A 放弃。',
      '生成代码不附带解释：sgpt --code "写一个快速排序函数"。',
      "接入本地免费模型（Ollama 等）或第三方兼容接口：按仓库 Wiki 的 Ollama 配置指南修改本地 .sgptrc 中的接口地址与模型名。",
      "可选终端快捷键集成：运行 sgpt --install-integration 后重启终端，在命令行按 Ctrl+l 可把建议命令直接填入当前输入行。",
    ],
    note: "协议 MIT；OpenAI 官方 API 默认按量付费（非免费），接第三方/本地模型时注意网络与接口兼容性；按 E 直接执行生成的 shell 命令有风险，建议先按 D 看懂再执行。",
  },
  {
    code: "0054",
    no: "G7",
    prep: ["支持 Windows / macOS / Linux；显卡驱动正常（使用 OpenGL 加速渲染）。"],
    install: [
      "从 GitHub Releases 下载安装包：Windows 选 .msi，macOS 选 .dmg，Linux 按发行版安装包或包管理器安装。",
      "安装后从开始菜单 / 启动台打开 Alacritty，默认配置文件为 TOML 格式。",
    ],
    config: [
      "Windows 配置文件路径：%APPDATA%\\alacritty\\alacritty.toml（官方 README 已核）；macOS / Linux 常用路径：~/.config/alacritty/alacritty.toml。",
      "新建该文件即可生效（保存后多数版本自动热重载），示例调整字体大小：[font] 段落下写 size = 13。",
      "需要更多键位绑定、配色或光标样式时，查阅官方文档对应版本的配置说明。",
    ],
    note: "协议 Apache-2.0；Alacritty 自身极简不带标签页复用功能，如需多窗格/复用器可搭配 tmux 或系统多窗口使用。",
  },
  {
    code: "0055",
    no: "G8",
    prep: [
      "官方桌面应用仅支持 macOS 与 Linux（Linux 版为 GTK 原生界面）；本条未将未核实的 Windows 桌面版列入平台。",
    ],
    install: [
      "macOS：访问官网下载页 https://ghostty.org/download 获取官方安装包（.dmg），打开后拖入 Applications 启动。",
      "Linux：按官网下载页对应发行版的安装说明获取包并安装（GTK 桌面环境体验最佳）。",
    ],
    config: [
      "Ghostty 开箱即带原生窗口、标签页与分屏、配色等丰富默认功能，多数用户不配置即可用。",
      "需要自定义字体、背景透明度、快捷键时，配置文件位于 ~/.config/ghostty/config （以官网文档说明路径为准）。",
      "配置选项名与说明可在官方文档站 https://ghostty.org/docs 查阅。",
    ],
    note: "协议 MIT；Linux 版使用 GTK 构建，非 GTK 桌面环境运行可能需额外安装 GTK 运行库。",
  },
  {
    code: "0056",
    no: "G9",
    prep: [
      "支持 Windows / macOS / Linux；WezTerm 自带终端复用器（类似 tmux），也可单独当普通终端用。",
    ],
    install: [
      "从官网或 GitHub Releases 列表下载对应平台安装包（Windows 安装包 / macOS dmg / Linux 发行版包）。",
      "注意原候选提示：仓库 latest 标签可能滞后，建议以 Releases 列表页时间最新版本或官网稳定版为准。",
    ],
    config: [
      "配置文件为 Lua 脚本：默认读取 ~/.wezterm.lua 或 ~/.config/wezterm/wezterm.lua。",
      "最小配置示例（三行结构）：先 local wezterm = require 'wezterm' 与 local config = wezterm.config_builder() ，再设 config.font_size = 12 ，最后 return config。",
      "多路复用（标签、分屏、工作区与连接远端会话）开箱可用，快捷键说明见官方文档。",
    ],
    note: "协议 MIT；修改 Lua 配置若写错语法，WezTerm 会弹窗提示错误行号并保留默认配置继续运行。",
  },
  {
    code: "0057",
    no: "G10",
    prep: [
      "Android 设备；无需 Root 即可运行大部分 Linux 软件包。",
      "重要：Google Play、F-Droid 与 GitHub 官方发布的 APK 签名不同，不同渠道之间不能直接覆盖安装（会导致签名冲突或数据丢失）。",
    ],
    install: [
      "推荐三选一并固定使用该渠道：GitHub Releases 下载 APK（已核资产）、F-Droid 版或官方 Google Play 版。",
      "若换渠道安装，先备份 Termux 内重要数据（如 home 目录个人文件）再卸载旧版，否则卸载会清空内部数据。",
    ],
    config: [
      "首次打开等待基础引导包安装完成，先执行 pkg update 升级软件源索引。",
      "常用包安装示例：pkg install git python nodejs clang 。",
      "需要访问手机相册/共享存储时执行 termux-setup-storage 并在系统弹窗中授予文件权限（之后会出现存储快捷目录）。",
    ],
    note: "协议 GPL-3.0（部分子包遵循各自许可）；请勿从不明论坛下载修改版 Termux 以防供应链风险。",
  },
  {
    code: "0058",
    no: "G11",
    prep: ["支持 Windows / macOS / Linux（支持 Apple Silicon 与 Intel Mac）。"],
    install: [
      "从 GitHub Releases 下载对应包：Windows 选 .msi，macOS 选 .dmg，Linux 选 .tar.gz 或 .rpm（已在 Release 资产中核到）。",
      "Windows 运行 msi 安装器；macOS 拖入应用程序；Linux 解压 tar.gz 后运行其中的 lapce 二进制。",
    ],
    config: [
      "用 File → Open Folder 打开项目目录，左侧文件树支持快速跳转（Ctrl+P / Cmd+P 模糊搜文件）。",
      "默认启用 Vim 模式，不熟悉 Vim 的用户可在设置中关闭 vim.enabled 切换为普通编辑器模式。",
      "需要 Python、Rust、C++ 等语言补全与诊断时，在插件/设置面板安装对应语言支持并确保本机装有对应语言服务器或编译器。",
    ],
    note: "协议 Apache-2.0；Lapce 更新较快，遇到问题可先查看仓库 Issues 是否已有已知反馈。",
  },
  {
    code: "0059",
    no: "G12",
    prep: [
      "Windows 11 体验最佳（Windows 10 亦可运行但部分材质降级），macOS 版当前为 beta 阶段（README 标 macOS 26 适配）；平台字段按已核 Windows / macOS 记录。",
      "先核对官网域名：官方仅认可 GitHub Releases、rustyfiles.com、官方 Scoop/Homebrew 与官方 SourceForge。",
    ],
    install: [
      "Windows 手动下载官方安装包：在 Releases 页下载 rustyfiles-win-Setup.exe 后运行（也可使用直链 https://github.com/gelenmedya/rustyfiles/releases/latest/download/rustyfiles-win-Setup.exe ）。",
      "Windows 用 Scoop 安装（README 原文命令）：先执行 scoop bucket add rustyfiles https://github.com/gelenmedya/scoop-rustyfiles ，再执行 scoop install rustyfiles/rustyfiles",
      "macOS 下载 rustyfiles-mac.dmg 拖入 Applications（已签名公证）；macOS 也可用 brew install --cask gelenmedya/rustyfiles/rustyfiles",
    ],
    config: [
      "首次启动先熟悉双栏与标签页切换、文件预览面板，暂不要急着开启接管系统桌面等实验功能。",
      "需要设为默认文件管理器（替代 Win+E 打开方式等）时，在 Settings → Advanced 中逐项开启。",
      "若安装时 Windows Defender 报木马提示：README 明确说明部分杀毒引擎会对未签名的安装器启动器误报（Wacatac.B!ml），可在 Release 说明末尾核对官方附带的 VirusTotal 扫描报告。",
    ],
    note: "协议 MIT；安全重点：作者 README 警示存在仿冒站 rustyfiles.org 分发内置挖矿木马的非官方文件，另有非官方 fork 与诱导粘贴 PowerShell 命令的诈骗信息，务必只从官方仓库 Releases 等上述官方渠道下载；Dock/桌面接管等实验功能默认关闭，开启前评估稳定性。",
  },
  {
    code: "0060",
    no: "G13",
    prep: [
      "支持 Windows / macOS / Linux；准备一块本地磁盘目录用于存放笔记库（笔记均为本地文件，不依赖云端锁定）。",
    ],
    install: [
      "从 GitHub Releases 下载对应包：Windows 选安装程序（或绿色版压缩包），macOS 选 .dmg（已核），Linux 选 AppImage（已核）。",
      "Linux AppImage 下载后在终端赋予执行权限（chmod +x 文件名）再运行。",
    ],
    config: [
      "首次启动创建一个新「笔记本（Notebook）」并选择本地存储文件夹，所有 .md 文件都在该目录下。",
      "新建 Markdown 笔记直接编辑，右侧/上方可查看大纲、标签与全文搜索结果。",
      "使用「导出」功能可将笔记导出为 HTML/PDF/图片等格式（具体格式以当前版本导出菜单为准）；笔记本可通过坚果云/Git 等自行同步整个目录。",
    ],
    note: "协议 LGPL-3.0（已核 LICENSE，比简报待核项更精确）；自行用第三方网盘同步时注意避免多端同时编辑造成冲突副本。",
  },
  {
    code: "0061",
    no: "G14",
    prep: [
      "仅支持 macOS / Linux（Zsh 环境），不支持 Windows 原生 cmd/PowerShell（Windows 可用 WSL 中 Zsh）。",
      "先确认当前默认 shell 是 Zsh：终端执行 echo $SHELL 。",
    ],
    install: [
      "方式一（npm 全局安装）：npm install --global pure-prompt",
      "方式二（Homebrew）：brew install pure",
      '方式三（手动克隆）：mkdir -p "$HOME/.zsh" 后执行 git clone https://github.com/sindresorhus/pure.git "$HOME/.zsh/pure"',
    ],
    config: [
      '编辑 ~/.zshrc 文件：若用 npm 安装但 prompt -l 找不到 pure，在 promptinit 之前加入 fpath+=("$(npm root -g)/pure-prompt")；若用 Homebrew 且非 brew 版 Zsh，加入 fpath+=("$(brew --prefix)/share/zsh/site-functions")；手动克隆则加入 fpath+=("$HOME/.zsh/pure")。',
      "在 ~/.zshrc 末尾加入两行启用主题：autoload -U promptinit; promptinit 和 prompt pure",
      "执行 exec zsh 重启当前 shell 查看新提示符效果；想恢复默认可注释掉 prompt pure 一行。",
    ],
    note: "协议 MIT；若其他 Oh My Zsh 主题配置与它冲突，确保 prompt pure 出现在 .zshrc 加载逻辑之后。",
  },
  {
    code: "0062",
    no: "G15",
    prep: [
      "需已安装 Node.js（提供 npx 命令）；首次运行会按需下载 Playwright 浏览器驱动（需联网，约数百 MB）。",
      "本条为浏览器自动化 MCP 服务（供 AI Agent 调用浏览器），与站内既有 Playwright 测试框架条目定位不同。",
    ],
    install: [
      "无需全局安装，直接用 npx 运行官方包：npx @playwright/mcp@latest",
      "手动接入通用 MCP 客户端时，在 MCP 配置 JSON 中添加：",
      '  { "mcpServers": { "playwright": { "command": "npx", "args": ["@playwright/mcp@latest"] } } }',
      '命令行一键添加示例（README 已核）：Claude Code 执行 claude mcp add playwright npx @playwright/mcp@latest ；Codex 执行 codex mcp add playwright npx "@playwright/mcp@latest"。',
    ],
    config: [
      "保存 MCP 配置后重启对应 AI 客户端，确认 MCP 列表中 playwright 状态为 connected。",
      "给 Agent 一个简单网页任务测试（如「打开官网首页，列出页面标题」），首次可能提示安装浏览器，按提示运行 playwright install 即可。",
      "默认通过无障碍树（accessibility snapshot）而非纯截图理解页面，通常比视觉点击更稳定、Token 消耗更低。",
    ],
    note: "协议 Apache-2.0；让 Agent 操作已登录账号的浏览器会话时，注意不要在它执行期间泄露敏感操作权限。",
  },
  {
    code: "0063",
    no: "G16",
    prep: [
      "准备 GitHub Personal Access Token（PAT）并授予最小必要权限（只读需求只给 read 权限），令牌仅保存在本地。",
      "运行方式二选一：本机已装 Docker，或下载 GitHub Releases 二进制（已核三平台二进制）/ Go 环境编译。",
    ],
    install: [
      "Docker 方式（推荐）：确保本机 Docker Desktop / dockerd 已启动，首次运行镜像会自动拉取 ghcr.io/github/github-mcp-server。",
      "二进制方式：从 Releases 下载对应系统压缩包解压，得到 github-mcp-server 可执行文件，运行 stdio 模式。",
      "Claude Code 添加示例（README 已核结构）：claude mcp add github -e GITHUB_PERSONAL_ACCESS_TOKEN=<你的令牌> -- docker run -i --rm -e GITHUB_PERSONAL_ACCESS_TOKEN ghcr.io/github/github-mcp-server",
    ],
    config: [
      '其他客户端通用 JSON 配置：command 填 docker，args 为 ["run", "-i", "--rm", "-e", "GITHUB_PERSONAL_ACCESS_TOKEN", "ghcr.io/github/github-mcp-server"]，并在该 MCP 条目的 env 中放入你的令牌。',
      "重启客户端后尝试一句简单指令验证连通：「列出我最近的 GitHub 仓库」。",
      "若只用于公开仓库只读查询，避免把有仓库写权限的管理员令牌直接交给自动化 Agent。",
    ],
    note: "协议 MIT；PAT 属于敏感凭据，切勿提交到代码仓库或发给不信任的第三方模型服务。",
  },
  {
    code: "0064",
    no: "G17",
    prep: [
      "本机安装 Python 3.10+（建议同时安装 uv 以加速包管理与运行）；若想用 TypeScript 版可查阅官方仓库 ts 目录说明。",
    ],
    install: [
      "Python 包安装命令：pip install fastmcp （或 uv pip install fastmcp ）。",
      "安装后在终端执行 fastmcp version 确认命令行工具可用。",
    ],
    config: [
      "新建一个 server.py 文件，用 from fastmcp import FastMCP 创建实例并用 @mcp.tool 装饰器声明一个简单工具函数。",
      "使用 fastmcp run server.py 直接以 stdio 模式启动 MCP 服务（接入 Claude Desktop / Cursor 等客户端的标准方式）。",
      "开发调试可视化界面可用官方提供的 Inspector 或按官方文档 gofastmcp.com 的部署/客户端指南测试（官方文档站：https://gofastmcp.com/ ）。",
    ],
    note: "协议 Apache-2.0；用 Python 框架开发 MCP 工具时，函数参数的类型注解与 docstring 会被自动提取为工具说明，写清楚能显著提升 AI 调用准确率。",
  },
  {
    code: "0065",
    no: "G18",
    prep: [
      "进阶 L4 自托管：需要一台装有 Docker 与 Docker Compose 的服务器或本机环境（可用云服务器 VPS 长期运行）。",
      "规划好对外访问域名/端口与 HTTPS 证书（生产环境自动化 Webhook 回调通常要求公网可达的 HTTPS 地址）。",
    ],
    install: [
      "打开官方文档部署页 https://www.activepieces.com/docs ，找到 Self-Hosted（自托管）章节。",
      "按文档下载官方 docker-compose 配置文件或执行官方一键安装脚本（生产环境推荐使用带持久化卷与队列的 Compose 方案）。",
      "在 Compose 环境变量中配置加密密钥、前端访问地址（AP_FRONTEND_URL）与管理员账号密码后启动服务。",
    ],
    config: [
      "在浏览器打开你的服务地址注册管理员账号，先在 UI 中跑通一个触发器 + 动作节点（Trigger → Action）的最小流程。",
      "把常用 SaaS 账号连接到对应 Piece（连接器），密钥通过平台内置加密凭据管理保存。",
      "如遇到 Webhook 收不到回调，检查公网域名 DNS、反向代理 HTTPS 设置与容器端口映射是否正确。",
    ],
    note: "许可：核心代码 MIT，packages/ee 等目录单独商业授权（已核 LICENSE）；L4 自托管需要自己负责数据库备份、版本升级与网络安全。",
  },
  {
    code: "0066",
    no: "G19",
    prep: [
      "进阶 L4 自托管：准备 Docker 与 Docker Compose 环境（推荐官方一键 Docker Compose 方案，省去手动配数据库）。",
      "准备至少一个模型服务提供方的 API Key，或使用本地模型接口（如 Ollama）。",
    ],
    install: [
      "访问官方部署文档 https://www.librechat.ai/docs （或仓库 README 的 Quick Start）获取官方 docker-compose 配置与 .env 模板。",
      "按文档说明配置 .env 中的密钥加密项（CREDS_KEY、CREDS_IV、JWT_SECRET 等，用官方文档给出的 openssl 命令生成随机串，不要沿用示例占位值）。",
      "运行 docker compose up -d 启动服务栈（含 MongoDB / MeiliSearch 等依赖容器，具体以版本 Compose 文件为准）。",
    ],
    config: [
      "在浏览器打开本机映射的 Web 端口（默认端口以 Compose 文件为准）注册第一个本地账号。",
      "登录后按界面提示添加模型端点（自定义端点可在 librechat.yaml 配置文件中声明）并测试对话。",
      "需要启用 MCP、RAG 知识库或联网搜索时，按文档分别配置 librechat.yaml 与对应向量/搜索服务密钥。",
    ],
    note: "协议 MIT；自托管开放公网访问时务必配置强密码、启用 HTTPS 并定期更新镜像与依赖安全补丁。",
  },
  {
    code: "0067",
    no: "G20",
    prep: [
      "进阶 L4 本地部署：支持 Windows / macOS / Linux；建议安装 uv 包管理器（README 新版推荐方式）与 Python 3.11 兼容运行环境。",
      "推荐先在本机准备一个本地推理服务（如 Ollama）和嵌入模型，以实现完全本地离线文档问答。",
    ],
    install: [
      "先安装 uv（Windows PowerShell 按 astral.sh 官方安装命令，macOS/Linux 执行 curl -LsSf https://astral.sh/uv/install.sh | sh ），并确保 Python 3.11 已安装。",
      '按 README 官方命令安装（macOS / Linux 单行）：uv tool install --python 3.11 --find-links https://wheels.privategpt.dev/packages/ "private-gpt[core]"',
      "Windows PowerShell 将反斜杠续行换为反引号续行，或直接写成一整行执行（参数与上面相同）。",
    ],
    config: [
      "先启动你的本地模型服务：例如在 Ollama 中拉取对话模型与嵌入模型（替换为自己的模型名）并运行 ollama serve 。",
      "在终端/ PowerShell 会话中设置环境变量指向本地推理服务接口：OPENAI_API_BASE 与 OPENAI_EMBEDDING_API_BASE（值填你本机推理服务的地址与端口，格式为 http://<本机推理地址>:<端口>/v1 ，不含敏感密钥）。",
      "运行启动命令：private-gpt serve ，启动后按终端提示的监听地址与端口在浏览器打开 Web UI（README 说明默认 UI 路径后缀为 /ui ，端口以启动日志为准）。",
      "在 UI 中上传 PDF / Markdown 等测试文档，提问并检查回答附带的引用来源片段。",
    ],
    note: "协议 Apache-2.0；纯 CPU 跑大模型推理与文档向量化速度较慢，建议按机器内存与显存选择小尺寸量化模型。",
  },
  {
    code: "0068",
    no: "G21",
    prep: [
      "这是一个「MCP 服务器清单索引」仓库，本身不是可直接安装运行的软件；浏览器能打开 GitHub 即可浏览。",
    ],
    install: [
      "点击本条上方「GitHub / 官网」按钮打开仓库 README，无需安装任何命令。",
      "在 README 页面使用浏览器页内查找（Ctrl+F / Cmd+F）搜索你需要的领域关键词（如 filesystem、postgres、browser、notion 等）。",
    ],
    config: [
      "找到感兴趣的 MCP 服务器后，点击进入其独立 GitHub 仓库阅读 README 的安装与配置要求。",
      "将该 MCP 服务器添加进你使用的 Agent / 客户端的 MCP 配置中（参考本条目集合内 G15 Playwright MCP、G16 GitHub MCP 的配置示例）。",
      "只挑选近期仍在维护、Star 与下载量健康、权限请求合理的 MCP 服务，第三方清单收录不代表官方安全背书。",
    ],
    note: "清单本身协议 MIT（各子项目许可以各自仓库为准）；给第三方 MCP 配置文件系统、Shell 或数据库权限前务必审查风险。",
  },
  {
    code: "0069",
    no: "G22",
    prep: ["资源索引清单仓库，无需安装；适合已在使用或准备学习 Claude Code 的用户收藏查阅。"],
    install: [
      "打开 GitHub 仓库页面浏览分类目录（技能 Skills、命令、子智能体 Subagents、钩子 Hooks、插件与工作流等）。",
      "根据你当前卡点找对应分类，而不是一次性全部安装。",
    ],
    config: [
      "选中清单里的具体工具/技能条目后，点进对应作者仓库按 README 安装到本机 Agent 环境。",
      "先从清单中的官方/高口碑入门工作流与配置规范学起，再逐步尝试第三方 Hooks（钩子会在特定事件自动执行脚本，需格外谨慎）。",
    ],
    note: "许可已核原文为 CC BY-NC-ND 4.0（非商业、禁止演绎，非 OSI 开源协议），转载或改编清单内容需遵守原许可。",
  },
  {
    code: "0070",
    no: "G23",
    prep: [
      "用于编码 Agent 的子智能体（subagents）、技能与命令集合；使用前确保已安装目标编码 Agent（如 Claude Code / Codex 等）和 Node.js（npx 安装方式）。",
    ],
    install: [
      "按需单个安装（官方 README 推荐方式之一，不会把整个仓库全塞进去）：npx skills add wshobson/agents --skill <技能名> （例如官方示例 --skill python-testing-patterns）。",
      "若使用 GitHub CLI 的 gh skill 扩展，也可按 README 提示用 gh 命令选择对应 Agent 安装器安装单个技能。",
      "手动方式：克隆仓库后，只把需要的 agent 定义文件或 SKILL.md 目录复制到你 Agent 对应的配置目录（如 .claude/agents/ 或 ~/.claude/skills/ 下，具体按 README 目标工具章节说明）。",
    ],
    config: [
      "重启编码 Agent 会话，在对话中直接描述匹配某子智能体职责的任务（例如测试覆盖审查、代码重构规划），Agent 会自动或手动委派给对应子智能体。",
      "多智能体并发跑任务会消耗更多模型 Token，建议先在单一明确任务上验证单个 agent 的效果。",
    ],
    note: "协议 MIT；这是第三方技能与提示词集合，安装前请自行阅读每个技能的脚本与提示词内容，确认无可疑命令或数据外发行为。",
  },
  {
    code: "0071",
    no: "G24",
    prep: [
      "海量 Agent Skill 库（支持 Claude Code / Codex / Cursor 等）；本机需安装 Node.js（npx）或新版 GitHub CLI（gh，支持 gh skill 命令）。",
      "由于库内技能数量庞大（数千个），强烈建议「按需挑选单技能安装」，切勿盲目全量导入。",
    ],
    install: [
      "安装前先浏览官方仓库 README 与 skills.sh 目录页，搜索你需要的技能路径（每个技能对应一个 SKILL.md 路径）。",
      "GitHub CLI 安装单个技能示例（官方 README 已核命令格式）：gh skill install sickn33/agentic-awesome-skills skills/brainstorming/SKILL.md --agent codex --scope user --pin v23.3.0 （把技能路径与 --agent 目标改成你要的）。",
      "也可按官方 README 指引使用 skills.sh 页面生成的 npx 安装命令安装选定技能到指定 Agent。",
    ],
    config: [
      "安装完成后重启目标编码 Agent，通过该技能的触发描述测试一次小任务。",
      "如果技能中包含辅助脚本（scripts/ 目录下的 .py / .sh / .js 文件），第一次运行前用编辑器打开脚本确认它只会读写预期目录。",
    ],
    note: "代码协议 MIT（库内个别聚合/第三方来源技能可能有各自说明）；这是技能集合，安装前务必自行审核每个技能的脚本与提示词内容。",
  },
  {
    code: "0072",
    no: "G25",
    prep: [
      "支持 Chrome、Edge、Firefox 等主流浏览器；建议在浏览器官方扩展商店安装以确保自动安全更新。",
    ],
    install: [
      "在浏览器扩展商店搜索「AdGuard」并认准官方开发者（AdguardTeam），点击安装添加扩展。",
      "若不便访问商店，也可从官方 GitHub Releases 页面获取发布包（已核 Release 资产，按 README 手动加载解压扩展）。",
    ],
    config: [
      "安装后点击工具栏 AdGuard 图标，打开防护开关并选择你信任的过滤器列表（默认基础过滤通常已足够，堆太多列表会拖慢页面加载）。",
      "遇到某网站排版异常时，点击图标里的「在此站点暂停保护」测试是否为规则误杀，必要时添加站点例外。",
      "不要用广告拦截扩展配合绕过付费墙脚本去访问付费内容。",
    ],
    note: "协议 GPL-3.0（已核）；浏览器扩展本身免费开源，与 AdGuard 付费桌面客户端是不同产品。",
  },
  {
    code: "0073",
    no: "G26",
    prep: ["本机已安装 Visual Studio Code（VS Code）。"],
    install: [
      "打开 VS Code 左侧扩展面板（Ctrl+Shift+X / Cmd+Shift+X），搜索 Prettier，认准发布者 esbenp.prettier-vscode 点击安装。",
      "也可在终端执行安装命令：code --install-extension esbenp.prettier-vscode",
    ],
    config: [
      "在 VS Code 设置（Ctrl+,）中搜索 format on save，勾选 Editor: Format On Save（或 Ctrl+Shift+P 执行 Format Document 手动格式化）。",
      "如果格式化不生效或弹出多个格式化工具冲突提示：右键代码选择「使用…格式化文档」，将默认格式化工具设为 Prettier - Code formatter。",
      "建议在项目根目录放一个 .prettierrc.json 统一团队配置（如 printWidth、singleQuote），避免每个人本地设置不同互相覆盖代码。",
    ],
    note: "扩展本身协议 MIT；它会读取项目根目录的 Prettier 配置文件（优先于 VS Code 个人设置），团队成员配置保持一致最重要。",
  },
  {
    code: "0074",
    no: "G27",
    prep: ["本机已安装 Visual Studio Code。"],
    install: [
      "在 VS Code 扩展商店搜索「Draw.io Integration」，认准发布者 hediet 并点击安装。",
      "或终端执行：code --install-extension hediet.vscode-drawio",
    ],
    config: [
      "在 VS Code 中新建文件，后缀命名为 .drawio （例如 architecture.drawio）并打开，会自动进入 draw.io 图形编辑界面。",
      "左侧拖入矩形、数据库、箭头等图形组件绘制架构图，按 Ctrl+S 保存（内容是可直接 diff 的 XML 文本格式）。",
      "需要临时查看导出图时可用扩展的导出 PNG/SVG 功能，方便贴到 README 文档里。",
    ],
    note: "协议 AGPL-3.0（已核）；图表源文件建议与代码一同用 Git 版本管理。",
  },
  {
    code: "0075",
    no: "G28",
    prep: ["本机已安装 Visual Studio Code。"],
    install: [
      "在 VS Code 扩展商店搜索「REST Client」，认准发布者 humao 并点击安装。",
      "或终端执行：code --install-extension humao.rest-client",
    ],
    config: [
      "新建一个以 .http 结尾的文件（例如 api.http），写入请求内容：第一行写 GET https://example.com/api/status ，回车空一行后点击上方出现的「Send Request」链接即可发请求。",
      "POST 带 JSON 请求示例：第一行写 POST https://example.com/api/login ，第二行写 Content-Type: application/json ，空一行后写 JSON 请求体。",
      "多个请求之间用三行分隔符 ### 分隔，放在同一个 .http 文件里逐个点击 Send Request 调试。",
      "敏感令牌不要明文写死在 .http 文件里提交 Git，可使用文件内变量或环境变量文件功能（参考扩展说明）。",
    ],
    note: "协议 MIT；发送携带真实生产环境 Cookie/Token 的请求前确认目标环境无误，避免误操作线上数据。",
  },
];
