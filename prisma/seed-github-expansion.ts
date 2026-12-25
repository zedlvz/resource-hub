import { PrismaClient } from "@prisma/client";
import { isSafeUrl, PLATFORMS, RESOURCE_TYPES } from "../lib/validation";
import { ID, type GithubCandidate, type GroupKind } from "./seed-github-expansion-data/shared";
import { SOFTWARE_CANDIDATES } from "./seed-github-expansion-data/software";
import { SKILL_CANDIDATES } from "./seed-github-expansion-data/skills";
import { PLUGIN_CANDIDATES } from "./seed-github-expansion-data/plugins";

// 顺序固定（与 UUID 一一对应），不可重排。
const CANDIDATES: GithubCandidate[] = [
  ...SOFTWARE_CANDIDATES,
  ...SKILL_CANDIDATES,
  ...PLUGIN_CANDIDATES,
];

const FORBIDDEN_TEXT_RE =
  /localhost|127\.0\.0\.1|192\.168\.|10\.\d+\.\d+\.\d+|172\.(1[6-9]|2\d|3[01])\.|[a-z]:\\|\/users\/|\/home\/|sk-[a-z0-9]{12,}/i;

const GROUP_TARGET: Record<GroupKind, { categoryId: string; resourceType: string }> = {
  software: { categoryId: ID.catSoftware, resourceType: "software" },
  skill: { categoryId: ID.catDoubaoSkill, resourceType: "doubao_skill" },
  plugin_ide: { categoryId: ID.catDoubaoPlugin, resourceType: "doubao_plugin" },
  plugin_browser: { categoryId: ID.catBrowserExt, resourceType: "plugin" },
};

/** 本批次 115 条固定 UUID（末段 000000020001–000000020073），供审核脚本精确筛选。 */
export function githubExpansionIds(): string[] {
  return CANDIDATES.map((_, index) => {
    const seq = String(20001 + index).padStart(12, "0");
    return `00000000-0000-4000-8000-${seq}`;
  });
}

function validateCandidate(item: GithubCandidate, id: string): void {
  if (item.name.length < 1 || item.name.length > 120)
    throw new Error(`${item.code} name 长度不合规`);
  if (item.tagline.length < 1 || item.tagline.length > 200)
    throw new Error(`${item.code} tagline 长度不合规`);
  if (item.licenseType !== null && item.licenseType.length > 40)
    throw new Error(`${item.code} licenseType 过长`);
  if (
    item.platforms.length < 1 ||
    item.platforms.some((p) => !(PLATFORMS as readonly string[]).includes(p))
  ) {
    throw new Error(`${item.code} platforms 不合法`);
  }
  const target = GROUP_TARGET[item.group];
  if (!target || !(RESOURCE_TYPES as readonly string[]).includes(target.resourceType)) {
    throw new Error(`${item.code} group/resourceType 不合法`);
  }
  if (!/^00000000-0000-4000-8000-[0-9a-f]{12}$/.test(id))
    throw new Error(`${item.code} UUID 格式错误`);

  const urls = [item.officialUrl, item.githubUrl, item.downloadUrl].filter(
    (u): u is string => typeof u === "string" && u.length > 0,
  );
  for (const url of urls) {
    if (url.length > 500 || !isSafeUrl(url)) throw new Error(`${item.code} 非安全公网 URL：${url}`);
  }
  if (item.officialUrl.length === 0) throw new Error(`${item.code} officialUrl 不能为空`);
  if (FORBIDDEN_TEXT_RE.test(JSON.stringify(item))) {
    throw new Error(`${item.code} 文案包含内网地址/密钥样式/本机路径`);
  }
}

export async function seedGithubExpansion(prisma: PrismaClient): Promise<number> {
  if (CANDIDATES.length !== 115) throw new Error(`候选数量应为 115，实际为 ${CANDIDATES.length}`);
  const ids = githubExpansionIds();
  const validTagIds = new Set<string>([
    ID.tagOss,
    ID.tagDev,
    ID.tagFree,
    ID.tagCross,
    ID.tagAuto,
    ID.tagBrowser,
  ]);

  const categoryIds = [...new Set(CANDIDATES.map((c) => GROUP_TARGET[c.group].categoryId))];
  const [admin, categories, tags] = await Promise.all([
    prisma.user.findUnique({ where: { id: ID.admin }, select: { id: true } }),
    prisma.category.findMany({ where: { id: { in: categoryIds } }, select: { id: true } }),
    prisma.tag.findMany({ where: { id: { in: [...validTagIds] } }, select: { id: true } }),
  ]);
  if (!admin || categories.length !== categoryIds.length || tags.length !== validTagIds.size) {
    throw new Error("缺少管理员或基础分类/标签，请先运行 npm run db:seed。");
  }

  const codes = new Set<string>();
  const githubUrls = new Set<string>();
  for (let i = 0; i < CANDIDATES.length; i++) {
    const item = CANDIDATES[i];
    const id = ids[i];
    if (codes.has(item.code)) throw new Error(`编号重复：${item.code}`);
    codes.add(item.code);
    if (githubUrls.has(item.githubUrl.toLowerCase()))
      throw new Error(`仓库重复：${item.githubUrl}`);
    githubUrls.add(item.githubUrl.toLowerCase());
    validateCandidate(item, id);
    for (const tag of item.tags) {
      if (!validTagIds.has(tag)) throw new Error(`${item.code} 非法标签 ID：${tag}`);
    }

    const target = GROUP_TARGET[item.group];
    await prisma.resource.upsert({
      where: { id },
      update: {},
      create: {
        id,
        name: item.name,
        tagline: item.tagline,
        description: item.description,
        categoryId: target.categoryId,
        resourceType: target.resourceType as (typeof RESOURCE_TYPES)[number],
        platforms: item.platforms,
        licenseType: item.licenseType,
        isOpenSource: item.isOpenSource,
        officialUrl: item.officialUrl,
        githubUrl: item.githubUrl,
        downloadUrl: item.downloadUrl,
        docsUrl: null,
        tutorialUrl: null,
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

  console.log(
    `GitHub expansion seed completed: ${ids.length} upserted (idempotent, status=pending on create).`,
  );
  return ids.length;
}

async function mainStandalone() {
  const prisma = new PrismaClient();
  try {
    await seedGithubExpansion(prisma);
  } finally {
    await prisma.$disconnect();
  }
}

if (process.argv[1] && /seed-github-expansion\.(ts|js)$/.test(process.argv[1])) {
  mainStandalone().catch((error: unknown) => {
    console.error(error);
    process.exit(1);
  });
}
