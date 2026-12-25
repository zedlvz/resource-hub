export const YUNX_SUPPORTED_PAN_TYPES = [
  "quark",
  "uc",
  "xunlei",
  "baidu",
  "mobile139",
  "123",
  "115",
  "guangya",
  "lanzou",
  "ilanzou",
] as const;

export type YunxSupportedPanType = (typeof YUNX_SUPPORTED_PAN_TYPES)[number];

export const PAN_TYPE_LABELS: Record<string, string> = {
  quark: "夸克",
  uc: "UC",
  xunlei: "迅雷",
  baidu: "百度",
  mobile139: "移动云盘139",
  "123": "123云盘",
  "115": "115网盘",
  guangya: "光鸭云盘",
  lanzou: "蓝奏云",
  ilanzou: "蓝奏优享",
  tianyi: "天翼云盘（仅手动复制）",
  github: "GitHub",
  direct: "普通直链",
};

export const TIANYI_PAN_TYPE = "tianyi";
export const MANUAL_PAN_HINT = `云析支持列表：${YUNX_SUPPORTED_PAN_TYPES.join(", ")}（tianyi 仅支持手动复制下载）`;

export function isYunxSupportedPanType(
  panType: string | null | undefined,
): panType is YunxSupportedPanType {
  return (
    Boolean(panType) && (YUNX_SUPPORTED_PAN_TYPES as readonly string[]).includes(panType as string)
  );
}

export function isTianyiPanType(panType: string | null | undefined): boolean {
  return panType === TIANYI_PAN_TYPE;
}
