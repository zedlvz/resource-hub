export const TOOL_GROUP_IDS = ["data", "web", "text", "image", "time"] as const;
export type ToolGroupId = (typeof TOOL_GROUP_IDS)[number];

export interface ToolGroupMeta {
  id: ToolGroupId;
  label: string;
}

export const TOOL_GROUPS: ToolGroupMeta[] = [
  { id: "data", label: "数据与编码" },
  { id: "web", label: "Web 与开发" },
  { id: "text", label: "文本与效率" },
  { id: "image", label: "图像与设计" },
  { id: "time", label: "时间与实用" },
];

export const TOOL_IDS = [
  "json",
  "json-csv",
  "diff",
  "yaml-json",
  "xml",
  "codec",
  "jwt",
  "hash",
  "radix",
  "password-gen",
  "uuid",
  "regex",
  "url",
  "html-entity",
  "cron",
  "http-status",
  "cidr",
  "naming",
  "lorem",
  "char-count",
  "text-lines",
  "width-punct",
  "s2t",
  "case",
  "draw",
  "unit",
  "date-diff",
  "contrast",
  "color",
  "qrcode",
  "img-base64",
  "base64-img",
  "img-compress",
  "img-format",
  "color-picker",
  "timestamp",
  "timezone",
  "markdown",
  "password-strength",
  "chmod",
] as const;

export type ToolId = (typeof TOOL_IDS)[number];

export interface ToolMeta {
  id: ToolId;
  groupId: ToolGroupId;
  name: string;
  description: string;
  keywords: string;
}

export const TOOLS: ToolMeta[] = [
  {
    id: "json",
    groupId: "data",
    name: "JSON 格式化",
    description: "格式化、压缩与校验 JSON，支持 2/4 空格缩进。",
    keywords: "json 格式化 压缩 校验",
  },
  {
    id: "json-csv",
    groupId: "data",
    name: "JSON ↔ CSV",
    description: "对象数组与 CSV 表格互转，兼容引号、逗号与换行。",
    keywords: "json csv 转换 表格 excel",
  },
  {
    id: "diff",
    groupId: "data",
    name: "JSON / 文本 Diff",
    description: "对比两段文本或 JSON 的行级差异，高亮新增与删除。",
    keywords: "diff 对比 差异 比较",
  },
  {
    id: "yaml-json",
    groupId: "data",
    name: "YAML ↔ JSON",
    description: "常见 YAML 配置与 JSON 互转（本地子集解析）。",
    keywords: "yaml yml json 转换 配置",
  },
  {
    id: "xml",
    groupId: "data",
    name: "XML 格式化",
    description: "XML 美化缩进、压缩与语法错误提示。",
    keywords: "xml 格式化 压缩",
  },
  {
    id: "codec",
    groupId: "data",
    name: "Base64 / URL 编解码",
    description: "UTF-8 安全的 Base64 与 URL 百分号编码解码。",
    keywords: "base64 url encode decode 编码",
  },
  {
    id: "jwt",
    groupId: "data",
    name: "JWT 解析",
    description: "本地解码 JWT Header 与 Payload，查看过期时间（不验签）。",
    keywords: "jwt token 解析 解码",
  },
  {
    id: "hash",
    groupId: "data",
    name: "Hash 摘要",
    description: "使用 Web Crypto 计算 SHA-1、SHA-256、SHA-512 摘要。",
    keywords: "hash sha1 sha256 sha512 哈希",
  },
  {
    id: "radix",
    groupId: "data",
    name: "进制转换",
    description: "2–36 进制整数互转，BigInt 支持超大整数。",
    keywords: "进制 二进制 十六进制 hex 转换",
  },
  {
    id: "password-gen",
    groupId: "data",
    name: "随机密码生成",
    description: "基于 crypto.getRandomValues 的无偏差随机密码。",
    keywords: "密码 随机 生成 password",
  },
  {
    id: "uuid",
    groupId: "data",
    name: "UUID 生成",
    description: "批量生成符合 RFC 4122 的 UUID v4。",
    keywords: "uuid guid 生成",
  },

  {
    id: "regex",
    groupId: "web",
    name: "正则测试",
    description: "实时测试正则匹配与高亮，支持常用 flag。",
    keywords: "regex 正则 测试 匹配",
  },
  {
    id: "url",
    groupId: "web",
    name: "URL 解析",
    description: "拆解协议、域名、端口、路径与查询参数。",
    keywords: "url 解析 链接 参数 query",
  },
  {
    id: "html-entity",
    groupId: "web",
    name: "HTML 实体编解码",
    description: "HTML 特殊字符与实体互转，安全防脚本执行。",
    keywords: "html entity 实体 转义",
  },
  {
    id: "cron",
    groupId: "web",
    name: "Cron 表达式解析",
    description: "5 段 Cron 中文解释与未来 5 次触发时间预览。",
    keywords: "cron 定时 表达式 crontab",
  },
  {
    id: "http-status",
    groupId: "web",
    name: "HTTP 状态码速查",
    description: "常见 HTTP 状态码含义与排查提示速查。",
    keywords: "http 状态码 404 500 状态",
  },
  {
    id: "cidr",
    groupId: "web",
    name: "IP / CIDR 子网计算",
    description: "计算 IPv4 网络地址、广播、掩码、可用主机范围。",
    keywords: "ip cidr 子网 掩码 网段",
  },
  {
    id: "naming",
    groupId: "web",
    name: "命名风格转换",
    description: "camelCase、PascalCase、snake_case、kebab-case 互转。",
    keywords: "命名 camel snake kebab 变量名",
  },
  {
    id: "lorem",
    groupId: "web",
    name: "占位文本生成",
    description: "生成中英文占位段落，方便排版预览。",
    keywords: "lorem 占位 假文 文本",
  },

  {
    id: "char-count",
    groupId: "text",
    name: "字数 / 行数统计",
    description: "统计汉字、英文单词、字符、行数与段落数。",
    keywords: "字数 字符 行数 统计 计数",
  },
  {
    id: "text-lines",
    groupId: "text",
    name: "文本去重 / 排序",
    description: "按行去重、正逆排序、去空行、去首尾空格。",
    keywords: "去重 排序 去空行 行处理",
  },
  {
    id: "width-punct",
    groupId: "text",
    name: "全半角 / 标点转换",
    description: "全角半角字符与常用中英文标点互转。",
    keywords: "全角 半角 标点 中文 英文",
  },
  {
    id: "s2t",
    groupId: "text",
    name: "简繁转换",
    description: "内置字表离线简体中文与繁体中文互转。",
    keywords: "简体 繁体 简繁 转换",
  },
  {
    id: "case",
    groupId: "text",
    name: "大小写转换",
    description: "全大写、全小写、首字母大写、句首大写等。",
    keywords: "大小写 upper lower 转换",
  },
  {
    id: "draw",
    groupId: "text",
    name: "随机抽签 / 分组",
    description: "名单随机洗牌、抽取中签者与随机分组。",
    keywords: "抽签 分组 随机 名单 抽奖",
  },
  {
    id: "unit",
    groupId: "text",
    name: "单位换算",
    description: "长度、重量、温度、数据容量与速度换算。",
    keywords: "单位 换算 长度 温度 容量",
  },
  {
    id: "date-diff",
    groupId: "text",
    name: "日期差 / 工作日",
    description: "计算日期间隔天月数、工作日与节假日扣除。",
    keywords: "日期差 工作日 天数 计算",
  },

  {
    id: "contrast",
    groupId: "image",
    name: "颜色对比度",
    description: "WCAG 相对亮度对比度与 AA/AAA 可读性检查。",
    keywords: "颜色 对比度 contrast wcag",
  },
  {
    id: "color",
    groupId: "image",
    name: "颜色格式转换 + 色板",
    description: "HEX / RGB / HSL 互转与配色方案生成。",
    keywords: "颜色 hex rgb hsl 色板 配色",
  },
  {
    id: "qrcode",
    groupId: "image",
    name: "二维码生成",
    description: "纯本地生成二维码，导出 SVG 或 PNG。",
    keywords: "二维码 qr qrcode 生成",
  },
  {
    id: "img-base64",
    groupId: "image",
    name: "图片转 Base64",
    description: "本地选择图片读取为 Data URL / Base64。",
    keywords: "图片 base64 转码 file",
  },
  {
    id: "base64-img",
    groupId: "image",
    name: "Base64 转图片",
    description: "粘贴 Base64 字符串还原预览并下载图片。",
    keywords: "base64 图片 还原 解码",
  },
  {
    id: "img-compress",
    groupId: "image",
    name: "图片压缩",
    description: "Canvas 调整尺寸与质量压缩 JPG / WebP。",
    keywords: "图片 压缩 质量 缩放",
  },
  {
    id: "img-format",
    groupId: "image",
    name: "图片格式转换",
    description: "PNG / JPG / WebP 格式互转下载。",
    keywords: "图片 格式 转换 png jpg webp",
  },
  {
    id: "color-picker",
    groupId: "image",
    name: "图片取色 / 主色",
    description: "图片像素取色与主色调色板提取。",
    keywords: "取色 吸管 主色 色板 颜色",
  },

  {
    id: "timestamp",
    groupId: "time",
    name: "时间戳转换",
    description: "Unix 秒/毫秒时间戳与本地、UTC 时间互转。",
    keywords: "时间戳 timestamp unix 时间",
  },
  {
    id: "timezone",
    groupId: "time",
    name: "多时区换算",
    description: "基于 IANA 时区库的多时区时间对照（含夏令时）。",
    keywords: "时区 换算 timezone utc 时差",
  },
  {
    id: "markdown",
    groupId: "time",
    name: "Markdown 预览",
    description: "安全的本地 Markdown 渲染预览，不执行原始 HTML。",
    keywords: "markdown md 预览 渲染",
  },
  {
    id: "password-strength",
    groupId: "time",
    name: "密码强度检测",
    description: "本地估算密码熵并给出弱口令与结构建议。",
    keywords: "密码 强度 安全 检测",
  },
  {
    id: "chmod",
    groupId: "time",
    name: "Linux Chmod 计算",
    description: "数字权限与 rwx 符号权限双向换算。",
    keywords: "chmod linux 权限 755 777",
  },
];

export const TOOL_COUNT = TOOLS.length;

export function isToolId(value: string | undefined | null): value is ToolId {
  return typeof value === "string" && (TOOL_IDS as readonly string[]).includes(value);
}

export function getToolMeta(id: ToolId): ToolMeta {
  const found = TOOLS.find((item) => item.id === id);
  if (!found) throw new Error(`Unknown tool id: ${id}`);
  return found;
}

export function getRelatedTools(id: ToolId, count = 3): ToolMeta[] {
  const current = getToolMeta(id);
  const sameGroup = TOOLS.filter((item) => item.groupId === current.groupId && item.id !== id);
  if (sameGroup.length >= count) return sameGroup.slice(0, count);
  const others = TOOLS.filter((item) => item.groupId !== current.groupId && item.id !== id);
  return [...sameGroup, ...others].slice(0, count);
}
