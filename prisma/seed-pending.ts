import { PrismaClient } from "@prisma/client";
import { isSafeUrl, PLATFORMS, RESOURCE_TYPES } from "../lib/validation";
import { ID, type Candidate } from "./seed-pending-data/shared";
import { CORE_CANDIDATES } from "./seed-pending-data/core";
import { TD_CANDIDATES } from "./seed-pending-data/td";
import { G_CANDIDATES } from "./seed-pending-data/g";
import { H_CANDIDATES } from "./seed-pending-data/h";

// 候选顺序固定（与首次落库 UUID 一一对应），不可重排，避免生成新 UUID。
const CANDIDATES: Candidate[] = [
  ...CORE_CANDIDATES,
  ...TD_CANDIDATES,
  ...G_CANDIDATES,
  ...H_CANDIDATES,
];

const FORBIDDEN_TEXT_RE =
  /localhost|127\.0\.0\.1|192\.168\.|10\.\d+\.\d+\.\d+|172\.(1[6-9]|2\d|3[01])\.|[a-z]:\\|\/users\/|\/home\/|sk-[a-z0-9]{12,}/i;

function validateCandidate(item: Candidate, id: string): void {
  if (item.name.length < 1 || item.name.length > 120) {
    throw new Error(`${item.code} name 长度不合规`);
  }
  if (item.tagline.length < 1 || item.tagline.length > 200) {
    throw new Error(`${item.code} tagline 长度不合规（${item.tagline.length}）`);
  }
  if (item.licenseType !== null && item.licenseType.length > 40) {
    throw new Error(`${item.code} licenseType 超过 40 字`);
  }
  if (item.platforms.length < 1 || item.platforms.some((p) => !PLATFORMS.includes(p))) {
    throw new Error(`${item.code} platforms 不合法`);
  }
  if (!(RESOURCE_TYPES as readonly string[]).includes(item.resourceType)) {
    throw new Error(`${item.code} resourceType 不合法`);
  }
  if (!/^00000000-0000-4000-8000-[0-9a-f]{12}$/.test(id)) {
    throw new Error(`${item.code} UUID 格式不合法`);
  }
  const urls = [
    item.officialUrl,
    item.githubUrl,
    item.docsUrl,
    item.downloadUrl,
    item.tutorialUrl,
  ].filter((u): u is string => typeof u === "string" && u.length > 0);
  for (const url of urls) {
    if (url.length > 500 || !isSafeUrl(url)) {
      throw new Error(`${item.code} 存在非安全公网 URL：${url}`);
    }
  }
  const textBlob = JSON.stringify(item);
  if (FORBIDDEN_TEXT_RE.test(textBlob)) {
    throw new Error(`${item.code} 文案或链接包含内网地址/密钥样式/本机路径`);
  }
}

export async function seedPendingResources(prisma: PrismaClient): Promise<number> {
  if (CANDIDATES.length !== 81) {
    throw new Error(`候选数量应为 81，实际为 ${CANDIDATES.length}`);
  }

  const codes = new Set<string>();
  const items = CANDIDATES.map((item, index) => {
    if (codes.has(item.code)) throw new Error(`编号重复：${item.code}`);
    codes.add(item.code);
    const seq = String(10001 + index).padStart(12, "0");
    const id = `00000000-0000-4000-8000-${seq}`;
    validateCandidate(item, id);
    return { id, item };
  });

  const uniqueCategoryIds = [...new Set(CANDIDATES.map((c) => c.categoryId))];
  const tagIds = [ID.tagOss, ID.tagDev, ID.tagFree, ID.tagCross, ID.tagAuto, ID.tagBrowser];
  const [admin, categories, tags] = await Promise.all([
    prisma.user.findUnique({ where: { id: ID.admin }, select: { id: true } }),
    prisma.category.findMany({
      where: { id: { in: uniqueCategoryIds } },
      select: { id: true },
    }),
    prisma.tag.findMany({ where: { id: { in: tagIds } }, select: { id: true } }),
  ]);
  if (!admin || categories.length !== uniqueCategoryIds.length || tags.length !== tagIds.length) {
    throw new Error("缺少管理员或基础分类/标签，请先运行 npm run db:seed 初始化基础数据。");
  }

  for (const { id, item } of items) {
    await prisma.resource.upsert({
      where: { id },
      update: {},
      create: {
        id,
        name: item.name,
        tagline: item.tagline,
        description: `${item.description}\n\n候选编号：${item.code}`,
        categoryId: item.categoryId,
        resourceType: item.resourceType,
        platforms: item.platforms,
        licenseType: item.licenseType,
        isOpenSource: item.isOpenSource,
        officialUrl: item.officialUrl,
        githubUrl: item.githubUrl ?? null,
        docsUrl: item.docsUrl ?? null,
        downloadUrl: item.downloadUrl ?? null,
        tutorialUrl: item.tutorialUrl ?? null,
        iconUrl: null,
        coverUrl: null,
        submitterId: ID.admin,
        status: "pending",
        reviewNote: null,
        reviewedById: null,
        reviewedAt: null,
        reportStatus: "none",
        featured: false,
        pinned: false,
      },
    });

    for (const tagId of item.tags) {
      await prisma.resourceTag.upsert({
        where: { resourceId_tagId: { resourceId: id, tagId } },
        update: {},
        create: { resourceId: id, tagId },
      });
    }
  }

  console.log(`Pending candidate seed completed: ${items.length} upserted (status=pending).`);
  return items.length;
}

async function mainStandalone() {
  const prisma = new PrismaClient();
  try {
    await seedPendingResources(prisma);
  } finally {
    await prisma.$disconnect();
  }
}

if (process.argv[1] && /seed-pending\.(ts|js)$/.test(process.argv[1])) {
  mainStandalone().catch((error: unknown) => {
    console.error(error);
    process.exit(1);
  });
}
