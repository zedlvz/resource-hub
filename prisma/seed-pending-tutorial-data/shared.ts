export interface StepGuide {
  /** 固定 UUID 末 4 位序号（"0001"–"0081"），与候选顺序一一对应 */
  code: string;
  /** 简报候选编号（A1–D6 等），保留在文末「候选编号：」 */
  no: string;
  /** 适用环境与准备要点 */
  prep: string[];
  /** 安装 / 接入步骤（D 类为观看与实操步骤） */
  install: string[];
  /** 配置与快速上手步骤 */
  config: string[];
  /** 注意事项（授权、付费、安全、合并说明等） */
  note: string;
  /** 站内教程互链补充说明（可选） */
  ref?: string;
  /** 已挂视频性质非安装实操时的说明（可选） */
  tutKind?: string;
  /** 教程类条目把「安装 / 接入步骤」标题替换为「观看与实操步骤」 */
  isCourse?: boolean;
}

export interface BiliVideoRef {
  bvid: string;
  title: string;
  owner: string;
  durationSec: number;
}

/** 固定 UUID：末段对应十进制 10001–10081（即 00000000-0000-4000-8000-000000010001 起） */
export function batchUuidFromCode(code: string): string {
  const n = Number.parseInt(code, 10);
  return `00000000-0000-4000-8000-${String(10000 + n).padStart(12, "0")}`;
}
