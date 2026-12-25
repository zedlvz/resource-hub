/** Display labels for enum values used by filters and summaries. */
export const RESOURCE_TYPE_LABELS: Record<string, string> = {
  software: "软件",
  plugin: "插件",
  ai_tool: "AI 工具",
  doubao_plugin: "插件",
  doubao_skill: "Skill",
  mcp: "MCP",
  opensource: "开源项目",
  script: "脚本",
  tutorial: "教程",
  other: "其他",
};

export const RESOURCE_STATUS_LABELS: Record<string, string> = {
  draft: "草稿",
  pending: "待审核",
  approved: "已通过",
  rejected: "已驳回",
  removed: "已下架",
  deleted: "已删除",
};

export const REPORT_STATUS_LABELS: Record<string, string> = {
  open: "待处理",
  resolved: "已处理",
  dismissed: "已驳回",
};

export const REPORT_REASON_LABELS: Record<string, string> = {
  illegal: "违法违规",
  infringement: "侵权",
  malware: "恶意程序",
  spam: "垃圾信息",
  offtopic: "内容不符",
  other: "其他",
};

export const SORT_OPTIONS = [
  { value: "latest", label: "最新收录" },
  { value: "hot", label: "最热浏览" },
  { value: "rating", label: "评分最高" },
] as const;
