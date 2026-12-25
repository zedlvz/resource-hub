# 资源收录站 · 完整产品与技术方案 v1.0

> 产品：面向开发者、AI 用户和普通电脑用户的「好用软件、浏览器插件、AI 工具、豆包插件、豆包 Skill、MCP、开源项目、脚本、教程、其他」导航 + 提交审核平台。
> 首版只收录外部链接，不托管安装包、压缩包、视频或大文件。
> 本文档为开工基线：技术栈、数据模型、接口、权限、页面、设计、安全合规、部署、阶段计划与验收标准。确认后据此进入开发。

---

## 目录
1. 产品定位与范围
2. 技术选型与理由
3. 信息架构与页面流程
4. 数据库设计（ER + 表字段 + 索引）
5. 接口 API 清单
6. 权限模型与状态机
7. 资源字段与链接/内容校验规则
8. 设计方案与设计契约
9. 安全与合规要求
10. 部署架构与环境变量
11. 分阶段计划与每阶段验收
12. 最终验收标准（10 条）
13. 待提供信息清单
14. 技能（Skill）调用分工

---

## 1. 产品定位与范围

### 1.1 定位
- **是什么**：可搜索、可筛选、可收藏评分的资源导航站；带用户提交、管理员审核、举报与后台管理。
- **不是什么**：不是短视频社区、不是游戏下载站、不是破解软件站、不是软件镜像站。
- **首版边界**：只存外链；图标/封面由提交者填 URL 或上传到对象存储；不抓取第三方网站内容与安装包。

### 1.2 首版必须完成（MVP 范围）
1. 用户注册、登录、退出、邮箱验证（验证码）。
2. 用户提交资源链接与信息。
3. 管理员审核、驳回、下架、删除、置顶、精选。
4. 公开资源列表、分类、标签、搜索、筛选、排序、详情页。
5. 用户收藏、评分、举报（收藏与举报为首版必做）。
6. 后台管理：用户管理、审核记录、操作日志。
7. 数据库持久化、可部署、HTTPS、域名、基础安全防护。
8. 响应式：优先电脑端，兼容平板与手机。

### 1.3 首版不做（后续迭代）
- 在线安装包托管、评论楼中楼（首版收藏+举报，评论可后续加）。
- Meilisearch / Elasticsearch 独立搜索服务（资源量起来再叠）。
- 站内私信、关注、动态流。
- 支付/商业化、广告位。

---

## 2. 技术选型与理由

### 2.1 结论

| 层 | 选型 | 理由 |
|---|---|---|
| 前端框架 | **Next.js 15（App Router）+ TypeScript** | 前后端同仓；SSR/SSG 利于导航站 SEO；服务端组件 + 客户端组件分工清晰 |
| 样式 / 组件 | **Tailwind CSS + shadcn/ui** | 主题变量化、组件可维护；不套现成后台模板；深色模式易扩展 |
| 后端 | **Next.js Route Handlers（API Routes）** | 首版不单独起 NestJS；服务端鉴权直接在 Route Handler 完成；后期接口复杂再拆独立服务 |
| 数据库 | **PostgreSQL 16** | 全文检索 `tsvector`、`JSONB`、数组类型对标签/平台/筛选友好；免费托管选择多 |
| ORM | **Prisma** | schema 即模型，迁移脚本成熟，类型安全；备选 Drizzle（更轻但迁移工具弱） |
| 认证 | **Auth.js（NextAuth v5）Credentials + Session Cookie** | 密码 argon2/bcrypt 哈希；HttpOnly + Secure + SameSite Cookie；会话过期/刷新/退出；令牌不进 localStorage |
| 校验 | **Zod** | 前后端共用表单与链接校验 schema |
| 图片存储 | **对象存储**（R2 / 阿里 OSS / 腾讯 COS，三选一）；首版可先 URL 直填 | 数据库只存 URL；上传走后端签名，前端不持有密钥 |
| 搜索 | PG `ILIKE` + 分词全文索引；>数千条再接 Meilisearch | 避免首版过度工程 |
| 日志/备份 | 结构化访问/错误日志；定时 `pg_dump` 备份到对象存储；`/api/health` 健康检查 | 满足上线可恢复要求 |
| 部署 | 境外 VPS + Docker Compose（Web + Postgres + Nginx + 证书） | 已选境外路线，无备案等待 |

### 2.2 明确不选及原因
- **NestJS 独立后端**：首版前后端分离会多一套部署与鉴权链路，性价比低。
- **MySQL**：可用，但 PG 的全文检索、JSONB、数组类型更适配标签筛选。
- **自研 Session**：可控但要自己管 Cookie 轮换、登出失效；首版用 Auth.js 更稳。
- **前端直传对象存储**：浏览器持有 OSS 密钥不安全；走后端签名或纯外链。
- **单文件 HTML 原型做正式版**：原型只用于看样子；真站必须有数据库、后端鉴权和工程化结构。

### 2.3 环境与运行时要求
- 本地开发：Node 22 LTS、npm（镜像源 `npmmirror`）、Docker Desktop（可选，本地跑 PG）。
- 生产：境外 VPS（建议 2 核 4G 起步）、Docker + Compose、Nginx、certbot/证书自动续期。

---

## 3. 信息架构与页面流程

### 3.1 站点地图

```
公开区
├─ 首页 /
│   ├─ 品牌标识、全局搜索框、登录/注册、提交资源按钮
│   ├─ 精选资源、最新资源、热门资源、分类入口
│   └─ 资源卡片：图标、名称、简介、分类、平台、标签、评分、更新时间
├─ 资源列表 /resources
│   ├─ 关键词搜索；分类/平台/授权/资源类型筛选；最新/最热/评分/收藏排序；分页
│   └─ 筛选条件同步到 URL（可分享）
├─ 资源详情 /resources/[id]
│   ├─ 名称、图标、封面、简介、分类、标签、平台、版本、授权
│   ├─ 官网/GitHub/文档/下载页/安装教程按钮
│   ├─ 详细介绍、截图、相关资源；收藏、评分、举报、分享
│   └─ 提交者信息、审核状态、外链风险提示
├─ 协议页 /terms /privacy /copyright /about
登录区
├─ /login /register /verify-email /forgot-password /reset-password
用户中心
├─ /me（概览：我的提交、收藏、评分、举报记录、账号设置）
├─ /me/submissions（状态 + 驳回原因）
├─ /me/favorites /me/ratings /me/reports
管理后台
├─ /admin（概览统计）
├─ /admin/resources（待审/资源管理，筛选 + 批量操作）
├─ /admin/reports（举报队列）
├─ /admin/users（用户管理）
└─ /admin/logs（操作日志）
```

### 3.2 核心流程

**提交流程**
```
登录用户 → 提交页填表 → 前端校验 → 服务端校验(协议/域名/重复/关键词)
→ 入库 status=pending → 用户在"我的提交"看到待审核 → 管理员审核
→ approved 公开展示 / rejected 显示原因（可改后重提）
```

**浏览流程**
```
访客 → 首页/列表 → 搜索/筛选/排序 → 详情 → 点外链（带风险提示）
登录用户 → 收藏 / 评分 / 举报
```

**审核流程**
```
管理员 → 待审列表 → 查看链接/提交者/历史 → 通过 / 驳回(必填原因) / 下架 / 恢复 / 删除
→ 动作写入 audit_logs → 相关计数与状态更新
```

### 3.3 页面状态要求（每个页面都覆盖）
加载中、空数据、网络错误、搜索无结果、权限不足（401/403）、表单成功/失败。

---

## 4. 数据库设计

### 4.1 ER 关系

```
users 1───* resources            提交者
users 1───* favorites            收藏
users 1───* ratings              评分
users 1───* reports              举报
users 1───* audit_logs           操作留痕
categories 1───* resources        主分类
resources *───* tags              resource_tags 多对多
resources 1───* favorites / ratings / reports / resource_views
resources 1───* audit_logs        状态变更历史
```

### 4.2 表结构

#### users 用户
| 字段 | 类型 | 约束/说明 |
|---|---|---|
| id | uuid | PK |
| email | varchar(190) | unique, not null |
| password_hash | varchar(255) | nullable，argon2/bcrypt；禁止明文 |
| nickname | varchar(60) | not null |
| role | enum | `visitor` / `user` / `admin`，default `user` |
| email_verified | bool | default false |
| verify_token | varchar(255) | nullable，含过期时间 |
| avatar_url | varchar(500) | nullable |
| status | enum | `active` / `banned`，default `active` |
| created_at | timestamptz | default now() |
| updated_at | timestamptz | |

#### categories 分类
| 字段 | 类型 | 说明 |
|---|---|---|
| id | uuid | PK |
| name | varchar(60) | unique not null |
| slug | varchar(60) | unique not null，URL 标识 |
| sort | int | default 0 |
| is_featured | bool | default false，首页入口 |

#### tags 标签
| 字段 | 类型 | 说明 |
|---|---|---|
| id | uuid | PK |
| name | varchar(40) | unique not null |
| slug | varchar(40) | unique |

#### resources 资源主表
| 字段 | 类型 | 说明 |
|---|---|---|
| id | uuid | PK |
| name | varchar(120) | not null 资源名称 |
| tagline | varchar(200) | not null 一句话简介 |
| description | text | not null 详细介绍 |
| category_id | uuid | FK → categories |
| resource_type | enum | `software` `plugin` `ai_tool` `doubao_plugin` `doubao_skill` `mcp` `opensource` `script` `tutorial` `other` |
| platforms | text[] | Windows/macOS/Linux/Web/iOS/Android |
| license_type | varchar(40) | nullable：开源协议名/免费/商业/未知 |
| is_open_source | bool | default false |
| version | varchar(40) | nullable 版本号 |
| official_url | varchar(500) | not null 官网 |
| github_url | varchar(500) | nullable |
| docs_url | varchar(500) | nullable |
| download_url | varchar(500) | nullable |
| tutorial_url | varchar(500) | nullable |
| icon_url | varchar(500) | nullable |
| cover_url | varchar(500) | nullable |
| screenshots | jsonb | 截图 URL 数组 |
| submitter_id | uuid | FK → users |
| status | enum | `draft` `pending` `approved` `rejected` `removed` `deleted`，default `pending` |
| review_note | text | nullable 驳回/审核备注 |
| reviewed_by | uuid | FK → users nullable |
| reviewed_at | timestamptz | nullable |
| views_count | int | default 0 |
| favorites_count | int | default 0 |
| rating_avg | numeric(3,2) | nullable |
| rating_count | int | default 0 |
| report_status | enum | `none` `pending` `handled`，default `none` |
| featured | bool | default false 精选 |
| pinned | bool | default false 置顶 |
| created_at | timestamptz | default now() |
| updated_at | timestamptz | |

#### resource_tags 资源-标签
| 字段 | 说明 |
|---|---|
| resource_id | FK → resources |
| tag_id | FK → tags |
| PK | (resource_id, tag_id) |

#### favorites 收藏
| 字段 | 说明 |
|---|---|
| id | PK |
| user_id | FK → users |
| resource_id | FK → resources |
| created_at | timestamptz |
| 唯一约束 | (user_id, resource_id) |

#### ratings 评分
| 字段 | 说明 |
|---|---|
| id | PK |
| user_id | FK → users |
| resource_id | FK → resources |
| score | int，check 1..5 |
| created_at / updated_at | timestamptz |
| 唯一约束 | (user_id, resource_id)，一人一评可改分 |

#### reports 举报
| 字段 | 说明 |
|---|---|
| id | PK |
| user_id | FK → users |
| resource_id | FK → resources |
| reason | enum `illegal` `infringement` `malware` `spam` `offtopic` `other` |
| detail | text nullable |
| status | enum `open` `resolved` `dismissed`，default `open` |
| handled_by | FK → users nullable |
| created_at / handled_at | timestamptz |

#### audit_logs 操作日志
| 字段 | 说明 |
|---|---|
| id | PK |
| actor_id | FK → users |
| action | varchar：approve/reject/remove/restore/delete/edit/ban/unban/feature/pin/report_handle |
| target_type | varchar：resource/user/report |
| target_id | varchar |
| detail | jsonb 变更前后摘要 |
| created_at | timestamptz |

#### resource_views 浏览记录（可选）
| 字段 | 说明 |
|---|---|
| id | PK |
| resource_id | FK → resources |
| user_id | FK → users nullable |
| ip_hash | varchar nullable，去重哈希，不存明文 IP |
| viewed_at | timestamptz |

### 4.3 索引
- resources：`(status, created_at)`、`(category_id, status)`、`(resource_type, status)`、`(favorites_count desc)`、`(rating_avg desc)`。
- resources：PG 全文索引 `tsvector(name, tagline, description)`。
- favorites/ratings/reports：`(user_id, resource_id)` 唯一或普通索引；reports `(status, created_at)`。
- 所有列表强制分页（LIMIT/OFFSET 或游标），禁止全量返回。

### 4.4 统计口径
- `views_count`：详情页打开 +1（按 ip_hash/用户去重，短时不重复计）。
- `favorites_count`：收藏/取消时同步增减。
- `rating_avg` / `rating_count`：评分新增或改分时重算均值。
- 计数以服务端聚合为准，前端不直接写计数。

---

## 5. 接口 API 清单

> 统一约定：返回 JSON；受保护接口未登录返回 401，越权返回 403；参数与响应均过 Zod 校验；写操作在服务端做鉴权与重复/合法性校验。

### 5.1 认证 Auth
| 方法 | 路径 | 权限 | 说明 |
|---|---|---|---|
| POST | `/api/auth/register` | 公开 | 注册；密码哈希；返回会话；发验证邮件 |
| POST | `/api/auth/login` | 公开 | 登录；HttpOnly Cookie |
| POST | `/api/auth/logout` | 登录 | 销毁会话 |
| POST | `/api/auth/verify-email` | 公开/登录 | 令牌校验 |
| POST | `/api/auth/forgot-password` | 公开 | 发送重置邮件 |
| POST | `/api/auth/reset-password` | 公开 | 凭令牌重置 |
| GET | `/api/auth/me` | 登录 | 当前用户 + 角色 |

### 5.2 资源（公开读）
| 方法 | 路径 | 权限 | 说明 |
|---|---|---|---|
| GET | `/api/resources` | 公开 | query：keyword/category/type/platform/license/sort/page/pageSize；分页 |
| GET | `/api/resources/[id]` | 公开 | 详情；浏览量 +1 |
| GET | `/api/resources/[id]/related` | 公开 | 同分类/同标签相关资源 |
| POST | `/api/resources` | 登录 | 提交；默认 pending；链接/重复校验 |
| PATCH | `/api/resources/[id]` | 本人/管理员 | 本人仅可改自己未通过的；管理员可编辑 |
| DELETE | `/api/resources/[id]` | 本人/管理员 | 本人仅可删自己未通过的；管理员软删除 |
| GET | `/api/me/resources` | 登录 | 我的提交（含状态/原因） |

### 5.3 收藏 / 评分 / 举报
| 方法 | 路径 | 权限 | 说明 |
|---|---|---|---|
| POST | `/api/resources/[id]/favorite` | 登录 | 收藏 |
| DELETE | `/api/resources/[id]/favorite` | 登录 | 取消收藏 |
| POST | `/api/resources/[id]/rating` | 登录 | 1–5 评分，可改分 |
| POST | `/api/resources/[id]/report` | 登录 | 提交举报 |
| GET | `/api/me/favorites` | 登录 | 收藏列表 |
| GET | `/api/me/ratings` | 登录 | 评分记录 |
| GET | `/api/me/reports` | 登录 | 举报记录 |

### 5.4 管理员 Admin
| 方法 | 路径 | 权限 | 说明 |
|---|---|---|---|
| GET | `/api/admin/stats` | 管理员 | 概览计数：待审/已通过/待举报/用户 |
| POST | `/api/admin/resources/[id]/approve` | 管理员 | 通过 |
| POST | `/api/admin/resources/[id]/reject` | 管理员 | 驳回，必填原因 |
| POST | `/api/admin/resources/[id]/remove` | 管理员 | 下架 |
| POST | `/api/admin/resources/[id]/restore` | 管理员 | 恢复 |
| DELETE | `/api/admin/resources/[id]` | 管理员 | 软删除 |
| POST | `/api/admin/resources/batch` | 管理员 | 批量通过/驳回/下架 |
| PUT | `/api/admin/resources/[id]/feature` | 管理员 | 精选/置顶切换 |
| GET | `/api/admin/reports` | 管理员 | 举报队列分页 |
| POST | `/api/admin/reports/[id]/handle` | 管理员 | 处理举报 |
| GET | `/api/admin/users` | 管理员 | 用户列表分页 |
| PATCH | `/api/admin/users/[id]` | 管理员 | 角色调整/封禁 |
| GET | `/api/admin/logs` | 管理员 | 操作日志分页筛选 |

### 5.5 基础设施
| 方法 | 路径 | 说明 |
|---|---|---|
| GET | `/api/health` | 健康检查（DB 连通性） |
| POST | `/api/upload/sign` | 登录用户，返回对象存储签名凭证；前端不持密钥 |

### 5.6 错误响应格式
```json
{ "error": { "code": "LINK_INVALID", "message": "链接协议不合法", "field": "official_url" } }
```
错误码覆盖：`UNAUTHORIZED`、`FORBIDDEN`、`VALIDATION`、`LINK_INVALID`、`DUPLICATE_RESOURCE`、`RATE_LIMITED`、`INTERNAL`。

---

## 6. 权限模型与状态机

### 6.1 角色
- **访客 visitor**：浏览、搜索、查看详情。
- **注册用户 user**：提交资源、收藏、评分、举报、管理自己的提交。
- **管理员 admin**：审核、下架、删除、编辑资源、管理用户、查看日志、处理举报。

### 6.2 权限矩阵

| 操作 | 访客 | 注册用户 | 管理员 |
|---|:--:|:--:|:--:|
| 浏览列表/搜索/详情 | ✅ | ✅ | ✅ |
| 查看外链跳转 | ✅ | ✅ | ✅ |
| 注册/登录/退出 | ✅ | ✅ | ✅ |
| 提交资源 | ❌ | ✅ | ✅ |
| 编辑自己的待审/草稿 | ❌ | ✅ | ✅ |
| 删除自己的提交 | ❌ | ✅（仅未通过） | ✅ |
| 收藏 / 评分 / 举报 | ❌ | ✅ | ✅ |
| 查看个人中心 | ❌ | ✅ | ✅ |
| 通过/驳回/下架/恢复/删除 | ❌ | ❌ | ✅ |
| 批量审核 | ❌ | ❌ | ✅ |
| 置顶 / 精选 | ❌ | ❌ | ✅ |
| 编辑他人资源 | ❌ | ❌ | ✅ |
| 用户管理（角色/封禁） | ❌ | ❌ | ✅ |
| 处理举报 | ❌ | ❌ | ✅ |
| 查看操作日志 | ❌ | ❌ | ✅ |

### 6.3 鉴权硬规则
- 管理员接口**服务端**校验 `role === admin`；前端隐藏按钮只是体验，不是安全边界。
- 普通用户调管理员接口 → 403；未登录调受保护接口 → 401。
- 资源归属校验：本人只能操作自己的提交；管理员除外。
- 密码 argon2/bcrypt 哈希；会话 Cookie：HttpOnly、Secure（生产）、SameSite=Lax、带过期与刷新。

### 6.4 资源状态机

```
draft ──提交──▶ pending ──通过──▶ approved ──下架──▶ removed ──恢复──▶ approved
                   │
                   └──驳回──▶ rejected（可修改后重新提交回 pending）

任意非 deleted ──管理员删除──▶ deleted（软删除，日志保留）
```

- 驳回必填 `review_note`，用户在「我的提交」可见。
- `approved` 才对公开展示；`pending/rejected/removed/deleted` 仅本人与管理员可见。

---

## 7. 资源字段与链接 / 内容校验规则

### 7.1 字段清单（对应需求）
名称、一句话简介、详细介绍、主分类、标签、支持平台、资源类型、官网/GitHub/文档/下载页/教程链接、图标 URL、封面 URL、版本号、授权类型、是否开源、上传者、提交时间、审核状态、审核备注、浏览量、收藏量、评分、举报状态。

### 7.2 链接校验（服务端）
- 允许：`https://`、合法 `http://` 下载地址。
- 禁止：`javascript:`、`data:`、`file:`、`mailto:` 以外的协议；`localhost`、`127.0.0.1`、内网网段（`10.*`、`172.16-31.*`、`192.168.*`）、`.local`/`.internal`。
- 重复检测：官网域名 + 路径归一化后与已存在资源比对，重复则提示"该资源已收录"。
- 可疑关键词：域名/简介命中违规词库时打标，进人工审核队列。
- URL 长度、编码、尾随空格归一化后入库。

### 7.3 内容安全门槛
- 禁止收录：破解/盗版、侵权素材、恶意程序、绕过付费工具、诈骗、赌博、色情、暴力、政治敏感及其他违法违规内容。
- 不自动抓取第三方图片/介绍/安装包；图标封面由提交者提供或用公开可复用素材。
- 详情页固定展示："外部链接由第三方提供，访问风险请自行判断"。

---

## 8. 设计方案与设计契约

### 8.1 视觉方向
- 类型：工具导航站；专业、清爽、信息密度适中、搜索优先。
- 主色：蓝色系（不复制任何现有站的 Logo、布局、文案、品牌资产）。
- 深色模式可选；首版保证浅色模式完整可用。
- 桌面端：左侧分类导航 + 顶部搜索；资源卡片网格。
- 所有交互覆盖：hover、active、disabled、loading、success、error。
- 动画不影响性能，尊重 `prefers-reduced-motion`。

### 8.2 设计执行顺序
1. 定方向：定位、视觉关键词、信息架构、色彩倾向、首页线框。
2. 立契约：参考图/品牌方向/组件规范固化为 `DESIGN_CONTRACT.md`。
3. 出规格：配色、字体、间距、卡片、按钮、表单、响应式断点。
4. 搭组件：shadcn/ui 落地可维护组件，不写一次性样式。
5. 控审美：去除 AI 模板感，定独家视觉语言。
6. 做审查：对齐、层级、对比度、文字溢出、移动端、交互状态逐项检查。
7. 磨动效：悬停、点击、加载、弹窗、页面切换与微动画；reduced-motion 降级。

### 8.3 设计契约（DESIGN_CONTRACT.md）要点
- **色彩**：主色/悬停/按下/浅底；中性色（背景/卡片/边框/主文字/次文字/占位）；语义色（成功/警告/错误/信息）；正文对比度 ≥4.5:1，大字 ≥3:1。
- **字体字号**：中文/西文/等宽字体族；字号阶梯 12/14/16/18/20/24/32；行高与字重。
- **间距栅格**：4/8/12/16/24/32/48；桌面 12 列；断点 640/768/1024/1280。
- **组件**：卡片（图标位/标题/简介/标签/评分/更新时间）、按钮（主/次/幽灵/危险 + 尺寸 + 状态）、表单（输入/下拉/标签选择/错误态/必填）、导航（侧栏/顶栏/面包屑）。
- **状态清单**：default/hover/active/disabled/loading/success/error/empty；空数据、加载、网络错误、无结果四态文案与插画位。
- **反模板约束**：不复制现有站；不滥用渐变、不大圆角堆砌。

### 8.4 响应式断点
| 断点 | 布局 |
|---|---|
| ≥1024px | 左侧分类导航 + 主内容，卡片网格 3–4 列 |
| 768–1023px | 侧栏收起为顶部横向分类，卡片 2–3 列 |
| <768px | 单列；导航折叠；筛选抽屉化；卡片单列 |

---

## 9. 安全与合规要求

### 9.1 应用安全
- 密码 argon2/bcrypt；禁止明文、禁止前端可逆加密。
- 会话 Cookie：HttpOnly、Secure（生产）、SameSite；登出即失效；定时轮换。
- 服务端鉴权：所有写接口与管理接口校验角色与归属。
- 输入校验：Zod；SQL/参数化走 ORM，避免拼接；防 XSS（输出转义、CSP 头）。
- 限流：登录/提交/举报/上传接口按 IP + 用户限流，防刷。
- CORS 白名单；安全响应头（CSP、X-Frame-Options、X-Content-Type-Options）。
- 密钥（DB、JWT/Session、对象存储、邮件）只存后端环境变量，不进前端代码与公开仓库。

### 9.2 数据合规
- 收集最小化：不存明文 IP（存哈希）；不收集与功能无关的个人信息。
- 提供用户协议、隐私政策、Cookie 说明、版权投诉入口与投诉邮箱。
- 提供账号注销/数据删除途径（首版可后台处理）。
- 对象存储桶私有读写，公网只通过后端签名或公开 CDN 访问指定对象。

### 9.3 内容合规
- 审核前置：未通过不公开展示；举报触发复核。
- 侵权投诉流程：收到投诉 → 下架争议资源 → 通知提交者 → 举证处理。
- 境外服务器：需说明国内访问速度、支付与内容责任由运营方承担；不投放违规内容。

---

## 10. 部署架构与环境变量

### 10.1 拓扑（境外 VPS + Docker Compose）
```
用户浏览器
   │ HTTPS (443)
Nginx（反向代理 + TLS 证书 + 静态资源缓存）
   │
Next.js Web 容器（Node 22，API Routes + SSR/SSG）
   │
PostgreSQL 容器（数据卷持久化，定时备份）
   │
对象存储（R2/OSS/COS）：图标/封面/截图
外部邮件服务：注册验证/重置/通知
```

### 10.2 Compose 服务
- `web`：Next.js 构建产物；环境变量注入。
- `db`：PostgreSQL 16；数据卷；仅内部网络暴露。
- `nginx`：80→443 跳转，TLS，反代 web。
- 备份：cron 定时 `pg_dump` → 上传对象存储，保留最近 N 份。

### 10.3 环境变量模板（.env.example）
```
# 数据库
DATABASE_URL=postgresql://user:password@db:5432/resources?schema=public

# 认证
NEXTAUTH_SECRET=__生成的随机串__
NEXTAUTH_URL=https://your-domain.com

# 对象存储（任选一家）
STORAGE_PROVIDER=r2|oss|cos
STORAGE_ACCESS_KEY_ID=__
STORAGE_ACCESS_KEY_SECRET=__
STORAGE_BUCKET=__
STORAGE_PUBLIC_BASE=__

# 邮件服务
MAIL_PROVIDER=resend|smtp
MAIL_API_KEY=__
MAIL_FROM=noreply@your-domain.com

# 站点
SITE_NAME=资源收录站
SITE_URL=https://your-domain.com
ADMIN_INIT_EMAIL=admin@example.com
```

### 10.4 部署清单
- 本地开发环境、DB 初始化脚本、迁移脚本、示例数据。
- 环境变量模板；密钥不入库。
- Dockerfile + docker-compose.yml + Nginx 配置 + 证书续期。
- 数据库定时备份、错误/访问日志、健康检查与基础监控。
- 管理员初始化：首次启动生成管理员邮箱占位，**强制首次登录改密**，不在代码写死默认密码。

---

## 11. 分阶段计划与验收

### 阶段一：产品与数据库
- **任务**：确认本方案；信息架构、页面流程、数据模型、API、权限矩阵；Prisma schema + 迁移脚本 + 示例数据。
- **验收**：schema 与第 4 节字段一一对应；空库迁移成功；示例数据可灌入；ER 图与状态机确认无误。

### 阶段二：账号与提交
- **任务**：注册/登录/退出/邮箱验证；用户中心；提交表单；上传入口；链接与重复校验。
- **验收**：密码哈希入库无明文；Cookie 安全；未登录不能提交；提交进 pending；非法协议/内网/重复被拒并提示；本人可见状态与原因。

### 阶段三：公开浏览
- **任务**：首页、列表、详情、搜索、筛选、分页、收藏、举报。
- **验收**：访客可搜索/筛选/翻页/详情；筛选态可分享 URL；登录用户可收藏/评分/举报；计数正确；全部分页；四态完整。

### 阶段四：审核后台
- **任务**：管理员登录、待审列表、通过/驳回/下架/恢复/删除、批量、用户管理、举报管理、日志。
- **验收**：服务端鉴权，普通用户 403；驳回必填原因；状态流转正确；动作写日志；举报可处理；用户可封禁/调角色。

### 阶段五：视觉打磨
- **任务**：设计契约、组件库、响应式、动效、设计审查。
- **验收**：桌面/平板/手机正常；对比度与键盘可达性通过；交互状态齐全；动效尊重 reduced-motion。

### 阶段六：部署上线
- **任务**：域名、HTTPS、数据库、对象存储、备份、监控、上线验收。
- **验收**：本地可跑；环境变量模板齐全；部署文档完整；密钥不泄露；DB 可备份恢复；HTTPS/Cookie/CORS/安全头通过；10 条最终验收回归。

---

## 12. 最终验收标准（10 条）
1. 访客可以搜索、筛选、查看资源详情。
2. 注册用户可以提交资源并查看审核状态。
3. 管理员可以审核、驳回、下架、删除并查看日志。
4. 未登录用户不能提交、收藏或进入后台。
5. 普通用户不能调用管理员接口。
6. 刷新、退出登录、重新登录后数据仍然存在。
7. 非法链接、重复资源、超大图片、数据库异常都有明确提示。
8. 网站在电脑和手机上均可正常使用。
9. 通过基础可访问性、对比度、键盘操作和移动端检查。
10. 生产环境 HTTPS，密钥不泄露，数据库可备份和恢复。

---

## 13. 待提供信息清单

### 13.1 域名与服务器（境外路线）
- [ ] 域名（是否已注册；想用的站名）
- [ ] 境外 VPS 提供商与规格（或已有服务器的登录方式）
- [ ] SSL：用 Let's Encrypt 自动续期，还是已有证书

### 13.2 数据库与存储
- [ ] 数据库：自建 PG（容器内）还是托管（Neon/Supabase）
- [ ] 对象存储：R2 / 阿里 OSS / 腾讯 COS（首版可先纯 URL 直填）

### 13.3 邮件服务
- [ ] 服务商（Resend / SMTP / 其他）与凭证（仅后端环境变量）

### 13.4 产品与品牌
- [ ] 网站名称、slogan、Logo/品牌色倾向
- [ ] 首批分类与资源类型是否沿用第 4 节枚举
- [ ] 初始管理员邮箱（首次登录强制改密）

### 13.5 合规文案
- [ ] 用户协议、隐私政策、版权投诉文案由谁提供（可先出模板）
- [ ] 投诉邮箱

---

## 14. 技能（Skill）调用分工

| 阶段 | 主用技能 | 职责 |
|---|---|---|
| 产品方案 | doubao-product-manager、architecture-designer、vibex | MVP 范围、架构、ER 图/状态机/API 图 |
| 全栈开发 | doubao-app-builder、doubao-coding-develop-frontend/backend-features、postgresql-database、sql-queries | 工程搭建、页面、接口、建表与查询 |
| 质量安全 | doubao-coding-review-code、doubao-coding-develop-unit-tests、doubao-product-qa、security-threat-review、cost-control | 审查、单测、QA 用例、安全评审、成本控制 |
| 设计打磨 | prcss-product-design、doubao-creative-design、doubao-visualization | 设计流程、视觉素材、图示 |
| 部署运维 | tencent-cloudbase/neon、docker-env-troubleshooting、doubao-cron-scheduler、ai-era-ci、no-mistakes | 托管、环境排查、备份、CI 检查、验收把关 |

> 备注：需求点名的 `frontend-design-direction`、`reference-design-contract`、`taste`、`impeccable`、`emil-design-eng`、`shadcn` 等开源设计技能当前未安装；编码前可按需从 GitHub 补装，现阶段以上述内置技能替代。

---

## 15. AI 协作与项目维护规矩（按"像工程师维护 AI 项目"方法落地）

> 背景：大模型按"单次任务跑通"被训练，天然不关心长期可维护性。本项目用「两层记忆 + 程序兜底 + 两道验收」防止代码越改越乱。这一节是给后续所有 Agent（包括我）的硬性约束。

### 15.1 两层记忆文件（放项目根目录）

**第一层 `VISION.md` —— 北极星（长期不变的原则 + 禁区，不写空话）**
- 记录这个站不可动摇的底线；走到岔路口 Agent 先对照它判断，不每步都问人。
- 审查时逐条比对，违背原则的改动即使能跑、测试全绿，也要打回。

**第二层 `AGENTS.md` —— 操作规矩（保持短，只放可执行规则）**
- 写技术栈、目录结构、命名规范、提交前检查、禁止项。
- 新增规则要谨慎：同一个问题至少出现两次、有真凭实据才允许写入；不许踩一次坑加三条。
- 规则字数只减不增；要精简先由 Agent 提议、用户点头后生效。

> 两份文件的初始草稿见交付的 `VISION.md`、`AGENTS.md`，随项目演进维护。

### 15.2 程序兜底（能确定性检查的，不交给 AI 自觉）

1. **Lint / 格式化安检门**：ESLint + Prettier 提交前自动跑；格式错误、未用变量、违反命名规范一律拦下，不靠 AI 自觉记。
2. **单文件行数硬上限**：默认 1000 行；超阈值必须先拆分再继续，逼着模块清晰，省后续上下文。
3. **冲突热点文件拆分**：多条任务线反复挤着改的文件优先拆分，避免互相冲突拖慢效率。
4. **类型与校验**：前后端共用 Zod schema；Prisma 类型闭环；接口出入参过校验。

### 15.3 测试策略（重点纠偏）

- **少信 AI 自写的单元测试**：AI 自写单测常是对自身理解的二次复述，测试挂了分不清是代码错还是测试错，甚至会改测试让它通过。
- **优先 E2E**：多写贴近真实用户从头点到尾的端到端流程（注册→提交→审核→浏览→收藏举报），这才是验收底线。
- 约束：不允许为了让测试通过而改测试；测试与实现矛盾时先停下说明，而不是迁就测试。

### 15.4 两道验收关

**第 1 道 · 独立验收（第三方验房师）**
- 写完不在同一上下文里自己签字；合并前在干净环境，用独立的、最好是不同厂家的 AI 对照"原始需求 + 改动记录"挑刺。
- 强度按风险分级：核心业务改动走全套对抗审查；边缘小改动轻量过关。

**第 2 道 · CI 与成本账本**
- 提交攒批：零碎提交按批次合并成较少大包，减少 CI 闸门次数；跨平台重复用例挪到发版前跑。
- 成本体检：定期统计各会话用量，按 7 天滑动窗口看单任务中位成本趋势，异常上涨定位烧钱点。
- 外部宕机保护：依赖的第三方平台/接口报错，先判断是否对方故障，提示后停手，不要陷入无限自查和重试烧额度。

### 15.5 Agent 动手时的硬性行为约束（写进提示词）

1. **不擅自重构**：只做本次任务要求的改动；看到"不够优雅"的旧代码不顺手优化、抽象、换写法。
2. **不偷开功能**：新功能/新开关必须用户主动要求开启，不默认启用、不默认接入主流程。
3. **不丢已有改动**：合并、覆盖、重写前先确认不破坏现有行为。
4. **机械活交给工具，判断留给人**：格式、命名、未用变量用工具解决；方向选择、产品取舍交人决定。
5. **文件超长先拆分**：超行数上限必须先拆分。
6. **测试优先 E2E**：不为通过而改测试；矛盾先停下说明。
7. **改动先对照 VISION.md**：提交前逐条比对，违背底线的改动不得提交。
8. **请示要收敛**：岔路口先按 VISION 判断；只有真正拿不准、影响方向的权衡才上报。
9. **外部异常先停手**：第三方报错先判是否对方故障，不无脑重试。

### 15.6 落地顺序（普通人版，不一开始搭大厂系统）
1. 先立 `VISION.md`（原则+禁区），审查逐条比对；
2. 配 lint 安检门；标出超大文件与冲突热点；
3. 关键改动走独立验收；建立成本与备份体检。

---

## 附：开工顺序建议
1. 确认本方案与技术栈；补齐第 13 节能提供的信息，缺项先用 `.env.example` 占位。
2. 决定是否补装缺失的设计技能。
3. 仓库初始化时落地第 15 节的 `VISION.md`、`AGENTS.md`、lint 与行数上限。
4. 进入阶段一：Prisma schema、迁移脚本、示例数据。
5. 每阶段交付可运行预览，确认后再进入下一阶段。
