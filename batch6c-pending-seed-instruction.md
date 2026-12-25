# 6C 收录候选 · pending 候选脚本落地指令（投喂 WorkBuddy）

> 数据源：`batch6c-resource-candidates-brief.md`（下称"候选简报"）。分期与远期项见 `BACKLOG.md`。
> 本指令是给 WorkBuddy 的开工话术：照此把候选条目写成幂等的 pending 候选 seed 脚本。

## 0. 一句话任务

按候选简报把全部候选条目写成一个**幂等的 pending 候选数据脚本**，新记录状态全部 `pending`，6C 空库重建时随 seed 一起灌入；**不改动既有 6 条示例数据，不动后端契约**。

## 1. 条目清单（编号一一对应，勿增删）

- A1–A12、B1/B2/B3/B6/B7、S1–S5、P1–P3、T1–T17、D1–D6、G1–G28、H1–H6。
- 逐条从候选简报对应表取：名称、一句话用途（tagline）、平台/授权、官网/仓库/文档/教程链接、安装档位与安装要点。
- **既有在库不重复收录**：Visual Studio Code、Playwright、Model Context Protocol、uBlock Origin（另有 2 条 pending/rejected 示例）。
- B5 已并入 A5，不重复建条目；P1 同 B7，不重复建条目。

## 2. 落库方式（硬性）

1. 新建独立脚本 `prisma/seed-pending.ts`（或工程现有 seed 组织下等价文件），**不要**把新记录混写进 `prisma/seed.ts` 既有 6 条。
2. 每条固定 UUID（沿用既有 `00000000-0000-4000-8000-…` 风格；避开既有占用段 `…0031–0036`），用 `upsert` 幂等：`update: {}`，`create:` 写入。
3. `submitterId` 用既有管理员 ID `00000000-0000-4000-8000-000000000001`；`status="pending"`；`reviewedById=null`、`reviewedAt=null`、`reviewNote=null`。
4. **不写评分/收藏/浏览/举报计数**：`viewsCount`、`favoritesCount`、`ratingAvg`、`ratingCount` 走模型默认值；`reportStatus="none"`；`featured=false`、`pinned=false`。
5. 种子串联：保持 `npm run db:seed` 一次性灌入既有示例 + 本次候选；串联方式（seed.ts 末尾调用，或 package.json 串行两个 tsx）按工程现状选，保证幂等、可重复执行不产生重复条目。

## 3. 字段映射（只用既有枚举，禁止新造取值）

**分类 categoryId**（沿用 seed.ts 既有分类 ID 常量）：

| 分类 slug | 分类 ID 常量 |
| --- | --- |
| software | catSoftware |
| browser-extensions | catBrowserExt |
| ai-tools | catAiTool |
| doubao-skills | catDoubaoSkill |
| mcp | catMcp |
| opensource | catOpensource |
| scripts | catScript |
| tutorials | catTutorial |
| others | catOther |

**resourceType** ∈ `software / plugin / ai_tool / doubao_plugin / doubao_skill / mcp / opensource / script / tutorial / other`，按候选简报各表标注取值。

**platforms** 从 `Windows / macOS / Linux / Web / iOS / Android` 取，至少 1 个。

**licenseType**：简报已给协议就填；标"待核/未知"时留 `null`，`isOpenSource` 按是否开源判定；**不臆造协议**。

**URL 字段**：

- `officialUrl` = 官网；`githubUrl` = 仓库；`docsUrl` = 官方文档/教程主页；`downloadUrl` = Release/商店/下载页；`tutorialUrl` = B 站视频（D 类条目或互链教程）。
- 只填公网 http/https；`localhost`、`127.0.0.1`、内网、保留 IP 一律不填；**本机路径、API Key、模型 ID、账号不进任何字段**。

**文案**：

- `tagline` = 简报"一句话用途"，≤200 字，最少字数说最精准用途。
- `description` = 安装/配置要点 + 前置依赖 + 教程，档位按第 4 条写入。
- 标签优先挂既有 6 个（开源/开发/免费/跨平台/自动化/浏览器），按条目性质选；**不新建标签**。

## 4. 安装档位写入 description（一期不改 schema）

- 当前 Resource 模型无"档位/命令/依赖"专用字段，本期也**不许改 schema**。档位与要点以标签式短句写进 `description`，格式示例：`[L1 直装] 需 Windows 10+；下载见官方 Release。`
- 档位定义与每条目档位见候选简报第八节 L0–L4；L3/L4 在 description 标"进阶/需自备环境"；L4 条目必须附部署教程/文档链接。
- 特别标注：
  - H1：注明"素材生成付费"。
  - G23/G24：注明"技能集合，安装前自行审核"。
  - S3：注明额外依赖本机编译的命令行网关（网关仓库待补，**不写本机路径**）。

## 5. 待核与留空项（不要硬填）

- 候选简报第十节"待用户补齐"项：P3 LobsterAI、B6 七牛 Conatus、S3 网关仓库、D 类课程链接——核实前对应 URL 留 `null`，只写用途。
- G/H 类 LICENSE、Release 资产、一条命令、平台支持录入前复核；简报标"待核"的先按已知信息填，未知留空，**不臆造命令与链接**。
- B6 七牛 Conatus 正式名/官网未核，按简报口径：不建条目，或建占位 pending 且 URL 全空。

## 6. 明确不做（红线）

- 不改 `schema.prisma`、迁移、`lib/`、`app/api` 守卫与状态机；不加新字段、不加新枚举。
- 不收录候选简报第九节红线：破解/盗版/作弊/绕过付费/恶意程序；**不托管安装包、不提供镜像、不做自动装机**。
- **ODE 第三方工具包（uy5.net）不整体导入**：不挂 ODE 站内链接与网盘链接；商业付费软件搬运、Adobe 授权绕过工具、游戏修改器一律剔除；其中标免费/开源的条目须先回官方官网/开源仓库核实，再按既有流程补录，未核实前不建条目（详见简报第十一节）。
- 不覆盖、不删除既有 seed 的 6 条示例与既有用户/分类/标签/互动数据。
- 不写任何 Key、内网地址、本机绝对路径。

## 7. 验收门禁（全部 exit 0 才算完成）

1. `npm run typecheck`
2. `npm run lint:eslint`
3. `npm run format:check`
4. `npm run build`
5. 数据自检：
   - 新脚本可重复执行，upsert 不产生重复条目；
   - 既有 6 条 resources 不变；新记录全部 `status=pending`、`reviewedById` 为空；
   - 新增条目数与候选简报条目数对得上（估算：A12 + B5 + S5 + P2 + P3 + T17 + D6 + G28 + H6，以简报实际为准；B5/P1 不重复建）；
   - 记录中无任何内网/localhost/Key/本机路径。
6. 完成后回报：新增条目数、按分类/类型分组计数、脚本文件路径、四门门禁结果、遗留待核项清单。
