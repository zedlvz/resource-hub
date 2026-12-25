import { PrismaClient } from "@prisma/client";
import { isSafeUrl } from "../lib/validation";
import { batchUuidFromCode, type StepGuide } from "./seed-pending-tutorial-data/shared";
import { BILI_VIDEOS } from "./seed-pending-tutorial-data/bili-videos";
import { GROUP_ABPS } from "./seed-pending-tutorial-data/group-a-b-p-s";
import { GROUP_TD } from "./seed-pending-tutorial-data/group-t-d";
import { GROUP_G } from "./seed-pending-tutorial-data/group-g";
import { GROUP_H } from "./seed-pending-tutorial-data/group-h";

const GUIDES: StepGuide[] = [...GROUP_ABPS, ...GROUP_TD, ...GROUP_G, ...GROUP_H];

const FORBIDDEN_TEXT_RE =
  /localhost|127\.0\.0\.1|192\.168\.|10\.\d+\.\d+\.\d+|172\.(1[6-9]|2\d|3[01])\.|[a-z]:\\|\/users\/|\/home\/|sk-[a-z0-9]{12,}/i;

interface ExistingResource {
  id: string;
  tagline: string;
  description: string;
  officialUrl: string;
  githubUrl: string | null;
  docsUrl: string | null;
  downloadUrl: string | null;
  tutorialUrl: string | null;
}

function numberedList(items: string[]): string {
  return items.map((text, i) => `${i + 1}. ${text}`).join("\n");
}

function buildTutorialLines(
  row: ExistingResource,
  nextTutorialUrl: string | null,
  guide: StepGuide,
): string {
  const lines: string[] = [];
  const verified = BILI_VIDEOS[guide.code];

  if (verified && nextTutorialUrl) {
    let line = `• B 站视频：《${verified.title}》（UP 主：${verified.owner}，时长约 ${Math.max(1, Math.round(verified.durationSec / 60))} 分钟）——已核在线可访问，点击上方「教程」按钮跳转观看。`;
    if (FORBIDDEN_TEXT_RE.test(line)) {
      line = `• B 站视频：已挂载与主题对应的公开视频（BV 号 ${verified.bvid}），点击上方「教程」按钮跳转观看。`;
    }
    lines.push(guide.tutKind ? `${line}（说明：${guide.tutKind}）` : line);
  } else if (nextTutorialUrl) {
    lines.push("• 配套教程：已挂载配套 B 站教程链接，点击上方「教程」按钮跳转观看。");
  } else {
    lines.push(
      "• B 站教程：暂未检索到标题与内容明确对口的公开教程，「教程」链接保持留空、不挂载无关视频；可先看下方官方文档 / 下载入口自学。",
    );
  }

  const officialLinks = [
    row.officialUrl ? `官网 ${row.officialUrl}` : null,
    row.githubUrl ? `GitHub ${row.githubUrl}` : null,
    row.docsUrl ? `文档 ${row.docsUrl}` : null,
    row.downloadUrl ? `下载页 ${row.downloadUrl}` : null,
  ].filter((v): v is string => Boolean(v));
  if (officialLinks.length > 0) {
    lines.push(`• 官方入口（也可直接点上方对应按钮）：${officialLinks.join("；")}`);
  } else {
    lines.push(
      "• 官方 / 下载入口：公开官网、仓库与下载地址尚未核实或为私有记录，故保持留空不附网址。",
    );
  }

  if (guide.ref) lines.push(`• 站内关联：${guide.ref}`);
  return lines.join("\n");
}

export function buildDescription(
  row: ExistingResource,
  guide: StepGuide,
  nextTutorialUrl: string | null,
): string {
  const tierMatch = row.description.match(/^\[[^\]]+\]/);
  const tierTag = tierMatch ? tierMatch[0] : "[详情]";
  const installTitle = guide.isCourse ? "【观看与实操步骤】" : "【安装 / 接入步骤】";
  const configTitle = guide.isCourse ? "【学习建议与验证】" : "【首次配置与上手】";

  return [
    `${tierTag} ${row.tagline}。`,
    `【适用环境与准备】\n${numberedList(guide.prep)}`,
    `${installTitle}\n${numberedList(guide.install)}`,
    `${configTitle}\n${numberedList(guide.config)}`,
    `【教程与官方入口】\n${buildTutorialLines(row, nextTutorialUrl, guide)}`,
    `【注意事项】\n• ${guide.note}`,
    `候选编号：${guide.no}`,
  ].join("\n\n");
}

export async function seedPendingTutorials(prisma: PrismaClient): Promise<number> {
  if (GUIDES.length !== 81) throw new Error(`步骤指南应为 81 条，实际为 ${GUIDES.length}`);
  const rows = await prisma.resource.findMany({
    where: { id: { in: GUIDES.map((g) => batchUuidFromCode(g.code)) } },
    select: {
      id: true,
      tagline: true,
      description: true,
      officialUrl: true,
      githubUrl: true,
      docsUrl: true,
      downloadUrl: true,
      tutorialUrl: true,
    },
  });
  if (rows.length !== 81) {
    throw new Error(
      `未找到全部 81 条候选记录（实际 ${rows.length} 条），请先运行 seedPendingResources。`,
    );
  }
  const byId = new Map(rows.map((r) => [r.id, r]));

  for (const guide of GUIDES) {
    const id = batchUuidFromCode(guide.code);
    const row = byId.get(id);
    if (!row) throw new Error(`缺少记录：${id}`);
    const verified = BILI_VIDEOS[guide.code];
    const nextTutorialUrl = verified
      ? `https://www.bilibili.com/video/${verified.bvid}`
      : (row.tutorialUrl ?? null);
    if (nextTutorialUrl && (nextTutorialUrl.length > 500 || !isSafeUrl(nextTutorialUrl))) {
      throw new Error(`${guide.code} tutorialUrl 非安全公网链接`);
    }
    const description = buildDescription(row, guide, nextTutorialUrl);
    if (description.length > 10000 || FORBIDDEN_TEXT_RE.test(description)) {
      throw new Error(`${guide.code} description 超长或包含违禁地址/路径`);
    }
    await prisma.resource.update({
      where: { id },
      data: { description, tutorialUrl: nextTutorialUrl },
    });
  }

  const withTutorial = await prisma.resource.count({
    where: { id: { in: GUIDES.map((g) => batchUuidFromCode(g.code)) }, tutorialUrl: { not: null } },
  });
  console.log(
    `Pending tutorials enriched: ${GUIDES.length} descriptions updated, ${withTutorial} with tutorialUrl.`,
  );
  return GUIDES.length;
}

async function mainStandalone() {
  const prisma = new PrismaClient();
  try {
    await seedPendingTutorials(prisma);
  } finally {
    await prisma.$disconnect();
  }
}

if (process.argv[1] && /seed-pending-tutorials\.(ts|js)$/.test(process.argv[1])) {
  mainStandalone().catch((error: unknown) => {
    console.error(error);
    process.exit(1);
  });
}
