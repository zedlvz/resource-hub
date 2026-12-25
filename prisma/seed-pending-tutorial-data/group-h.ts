import type { StepGuide } from "./shared";

export const GROUP_H: StepGuide[] = [
  {
    code: "0076",
    no: "H1",
    prep: [
      "进阶 L3 技能配置：需已安装支持 Skill 的编码 Agent（如 Claude Code / Codex 等）以及 Node.js（用于 npx 安装器）。",
      "若要让 Agent 驱动 Blender / Maya / ZBrush / Unreal / Unity 等外部软件，需你本机已安装对应软件并保持运行环境可用。",
      "费用前置确认：技能包本身免费开源（MIT），但出图/生成素材会调用 Scenario 的付费模型服务，需账号余额与授权。",
    ],
    install: [
      "按官方 README 安装全部默认技能集（在终端执行）：npx skills add scenario-labs/skills",
      "若只想安装某一个具体技能（如 scenario-image 图像生成），按 README 指定 --skill 参数：npx skills add scenario-labs/skills --skill scenario-image （想一次指定多个技能可在命令后追加多个 --skill）。",
      "运行安装命令后，终端会提示选择目标 Agent，按提示选中你使用的客户端完成写入。",
    ],
    config: [
      "重启你的 Agent 会话，让它列出刚安装的 scenario 系列技能确认加载成功。",
      "若涉及 Scenario API 调用或 MCP 服务连接，按仓库 README 指引在本机环境变量或配置中填入你的账号凭据（不要写进公开仓库）。",
      "先从简单的纯文本规划/提示词优化技能试起，确认满意后再调用计费出图技能或外部 3D 软件控制技能。",
    ],
    note: "特别注明：素材生成付费（出图走其付费模型）；外部 3D 软件驱动能力依赖本机软件与插件接口版本匹配。",
  },
  {
    code: "0077",
    no: "H2",
    prep: [
      "支持 Windows 与 macOS；电脑具备可用麦克风。",
      "本地离线语音识别需要在首次使用时下载模型文件（Whisper / Parakeet），准备足够磁盘空间并保持首次下载时网络畅通。",
    ],
    install: [
      "Windows：从 GitHub Releases 下载 .exe 安装包（已核有 Release 资产）并运行安装。",
      "macOS：下载 .dmg 安装包拖入 Applications；macOS 也可用 Homebrew 安装：brew install --cask amical （README 已核）。",
    ],
    config: [
      "首次启动按应用引导下载本地语音识别模型（模型越大精度越高、占用资源也越多，笔记本可先用默认推荐尺寸）。",
      "macOS 需在「系统设置 → 隐私与安全性」中授予「麦克风」与「辅助功能 / 输入监控」权限（用于全局热键监听与把文字输入到其他软件）。",
      "在设置中设定你习惯的唤醒热键，打开任意记事本或编辑器按下热键说话测试识别，再按热键结束输入。",
    ],
    note: "协议 MIT；模型下载完成后核心语音识别在本机离线完成，但仍建议查看应用隐私设置确认云同步/反馈类开关状态。",
  },
  {
    code: "0078",
    no: "H3",
    prep: [
      "进阶 L3 配置包：用于 Claude Code、Codex CLI 或 README 支持的宿主环境；需已安装对应编码 Agent、Git 与 Bash 兼容终端（Windows 建议 Git Bash / WSL）。",
    ],
    install: [
      "Claude Code 官方安装命令（README 原文）：git clone --single-branch --depth 1 https://github.com/garrytan/gstack.git ~/.claude/skills/gstack && cd ~/.claude/skills/gstack && ./setup",
      "OpenAI Codex CLI 官方安装命令（README 原文）：git clone --single-branch --depth 1 https://github.com/garrytan/gstack.git ~/gstack && cd ~/gstack && ./setup --host codex",
      "其他宿主（README 支持列表）请按仓库 README 对应宿主段落执行，不要混用目录。",
    ],
    config: [
      "安装脚本运行完成后重启编码 Agent 会话，输入技能说明中对应的命令或描述任务（如代码审查、QA 验证）。",
      "先在测试分支上体验其「审查 / QA / 带证据 PR」工作流，熟悉它生成测试证据与 PR 摘要的方式。",
      "启用破坏性命令守卫前，阅读仓库关于权限拦截与豁免规则的说明，确认它不会误拦你的正常部署脚本。",
    ],
    note: "协议 MIT；涉及命令守卫与自动 PR 流程，接入前请阅读仓库权限说明，建议在非关键仓库先演练。",
  },
  {
    code: "0079",
    no: "H4",
    prep: [
      "需 Node.js 与 React 19 前端工程；README 明确当前处于 Beta 阶段，基于 StyleX 样式方案，适合尝鲜与评估，不建议不加验证直接替换大型生产项目组件库。",
    ],
    install: [
      "安装核心与主题包（README 已核命令）：npm install @astryxdesign/core @astryxdesign/theme-neutral @stylexjs/stylex",
      "安装 CLI 开发依赖（二选一方式）：npm install -D @astryxdesign/cli",
      "初始化项目配置：npx @astryxdesign/cli init （若使用 pnpm/yarn 按 README 对应命令执行）。",
    ],
    config: [
      "确认 init 命令已在工程配置（如 Next.js / Vite 的构建配置）中正确注入 StyleX 编译支持。",
      "在入口布局文件按官方文档引入主题样式或主题 Provider，确保按钮/表格/弹窗等组件能正常继承主题令牌。",
      "先在一两个测试页面里拼装组件验证构建产物与样式优先级，遇到问题优先对照官方仓库 Issues。",
    ],
    note: "协议 MIT；处于 Beta 版本，升级 minor 版本时也请留意 CHANGELOG 是否有 Breaking Changes。",
  },
  {
    code: "0080",
    no: "H5",
    prep: [
      "面向 AI Agent 的 computer-use CLI（不走纯截图识别，而是读取系统无障碍树、按编号点击按钮再回验结果）。",
      "本机运行 Agent 的终端/进程必须被授予操作系统级「辅助功能（Accessibility）」权限；macOS 还可能需要屏幕录制权限供部分系统接口使用。",
    ],
    install: [
      "npm 全局安装（官方 README 已核命令，最简单）：npm install -g agent-desktop",
      "macOS 与 Linux 也可使用 Homebrew：brew install agent-desktop （README 注明暂无官方 Scoop 包）。",
      "也可从 GitHub Releases 下载对应平台二进制包解压使用（已核三平台二进制资产）。",
      "如果要把配套技能也装给 Agent：README 提供命令 npx skills add https://github.com/vercel-labs/agent-desktop --skill agent-desktop",
    ],
    config: [
      "安装后执行 agent-desktop --help 查看当前版本的子命令（观察窗口/元素树、点击、输入、回验等）。",
      "macOS 首次执行点击操作时若终端提示权限不足，到「系统设置 → 隐私与安全性 → 辅助功能」列表中勾选你的终端应用（Terminal / iTerm / VS Code 等）。",
      "先用无害应用练手：让 Agent 打开计算器或记事本完成一个简单操作，观察它读取无障碍树编号、点击与二次校验的完整闭环。",
    ],
    note: "协议 Apache-2.0；computer-use 拥有直接操控本机鼠标键盘/应用的能力，切勿让它在无人看管状态下执行支付、删库或发送不可逆消息等敏感操作。",
  },
  {
    code: "0081",
    no: "H6",
    prep: [
      "支持 Windows / macOS / Linux 桌面端；本机已安装你想远程控制的编码 Agent（如 Claude Code / Codex CLI 等）并能正常运行。",
    ],
    install: [
      "方式一（官网下载桌面安装包）：访问官网下载页获取 Windows / macOS / Linux 桌面端安装程序。",
      "方式二（Windows winget 包管理器，README 已核）：winget install T3Tools.T3Code",
      "方式三（免安装快速体验，README 已核）：终端执行 npx t3@latest",
    ],
    config: [
      "启动 t3code 后按界面提示添加你本机的编码 Agent 或工作区目录。",
      "如需手机远程控制：让手机和电脑处于网络可达环境，在手机端与桌面端之间扫描配对二维码（仅在你本人可信设备间配对）。",
      "配对成功后可在手机端查看编码 Agent 运行进度、审批权限请求；不需要远程控制时及时断开或关闭远程会话。",
    ],
    note: "协议 MIT；远程配对相当于把本机编码 Agent 的执行入口开放给远端设备，请仅在本人可信设备间操作并保管好配对凭证。",
  },
];
