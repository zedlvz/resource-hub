import { PrismaClient } from "@prisma/client";
import { isSafeUrl, PLATFORMS, RESOURCE_TYPES } from "../lib/validation";
import chunk01 from "./seed-reference-data/chunk-01.json";
import chunk02 from "./seed-reference-data/chunk-02.json";
import chunk03 from "./seed-reference-data/chunk-03.json";
import chunk04 from "./seed-reference-data/chunk-04.json";
import chunk05 from "./seed-reference-data/chunk-05.json";
import chunk06 from "./seed-reference-data/chunk-06.json";
import chunk07 from "./seed-reference-data/chunk-07.json";
import chunk08 from "./seed-reference-data/chunk-08.json";

export interface ReferenceCandidate {
  id: string;
  name: string;
  tagline: string;
  description: string;
  categoryId: string;
  resourceType: string;
  platforms: string[];
  licenseType: string | null;
  isOpenSource: boolean;
  version: string | null;
  officialUrl: string;
  githubUrl: string | null;
  downloadUrl: string | null;
  docsUrl: string | null;
  tutorialUrl: string | null;
  iconUrl: string | null;
  coverUrl: string | null;
  screenshots: string[] | null;
  tags: string[];
}

// 顺序固定（与 JSON 内 id 一一对应），不可重排已落库条目 id。
export const REFERENCE_CANDIDATES: ReferenceCandidate[] = [
  ...chunk01,
  ...chunk02,
  ...chunk03,
  ...chunk04,
  ...chunk05,
  ...chunk06,
  ...chunk07,
  ...chunk08,
] as unknown as ReferenceCandidate[];

const FORBIDDEN_TEXT_RE =
  /localhost|127\.0\.0\.1|192\.168\.|10\.\d+\.\d+\.\d+|172\.(1[6-9]|2\d|3[01])\.|[a-z]:\\|\/users\/|\/home\/|sk-[a-z0-9]{12,}/i;

const NSFW_RE =
  /nsfw|porn|hentai|onlyfans|undress|nudify|nude|18\+|\badult\b|casino|gambling|betting|keygen|warez|破解|盗版|色情|脱衣|赌博/i;

const ADMIN_ID = "00000000-0000-4000-8000-000000000001";

/** 本批次固定 UUID 列表（000000030001 起），供审核脚本精确筛选，绝不按模糊范围误伤旧数据。 */
export function referenceExpansionIds(): string[] {
  return REFERENCE_CANDIDATES.map((item) => item.id);
}

function validateCandidate(item: ReferenceCandidate): void {
  const prefix = item.id || "(missing-id)";
  if (!/^00000000-0000-4000-8000-00000003[0-9a-f]{4}$/.test(item.id)) {
    throw new Error(`${prefix} UUID 不在本批次号段`);
  }
  if (!item.name || item.name.length > 120) throw new Error(`${prefix} name 长度不合规`);
  if (!item.tagline || item.tagline.length > 200) throw new Error(`${prefix} tagline 长度不合规`);
  if (!item.description || item.description.length < 40)
    throw new Error(`${prefix} description 过短`);
  if (item.licenseType !== null && item.licenseType.length > 40)
    throw new Error(`${prefix} licenseType 过长`);
  if (
    !item.platforms.length ||
    item.platforms.some((p) => !(PLATFORMS as readonly string[]).includes(p))
  ) {
    throw new Error(`${prefix} platforms 不合法`);
  }
  if (!(RESOURCE_TYPES as readonly string[]).includes(item.resourceType)) {
    throw new Error(`${prefix} resourceType 不合法`);
  }
  const urls = [item.officialUrl, item.githubUrl].filter((u): u is string => Boolean(u));
  for (const url of urls) {
    if (url.length > 500 || !isSafeUrl(url)) throw new Error(`${prefix} 非安全公网 URL：${url}`);
  }
  if (!item.officialUrl || item.githubUrl?.toLowerCase().startsWith("http://localhost")) {
    throw new Error(`${prefix} officialUrl 不能为空`);
  }
  const text = JSON.stringify(item);
  if (FORBIDDEN_TEXT_RE.test(text)) throw new Error(`${prefix} 含内网地址/密钥样式/本机路径`);
  if (NSFW_RE.test(text)) throw new Error(`${prefix} 含违规敏感词`);
  if (/\b(undefined|NaN)\b/.test(`${item.name} ${item.tagline} ${item.description}`)) {
    throw new Error(`${prefix} 文案包含 undefined/NaN 字面量`);
  }
}

export async function seedReferenceExpansion(prisma: PrismaClient): Promise<number> {
  if (REFERENCE_CANDIDATES.length < 600 || REFERENCE_CANDIDATES.length > 1000) {
    throw new Error(`本批次候选数量应在 600-1000 之间，实际为 ${REFERENCE_CANDIDATES.length}`);
  }
  const validTagIds = new Set<string>([
    "00000000-0000-4000-8000-000000000021",
    "00000000-0000-4000-8000-000000000022",
    "00000000-0000-4000-8000-000000000023",
    "00000000-0000-4000-8000-000000000024",
    "00000000-0000-4000-8000-000000000025",
    "00000000-0000-4000-8000-000000000026",
  ]);

  const categoryIds = [...new Set(REFERENCE_CANDIDATES.map((c) => c.categoryId))];
  const [admin, categories, tags] = await Promise.all([
    prisma.user.findUnique({ where: { id: ADMIN_ID }, select: { id: true } }),
    prisma.category.findMany({ where: { id: { in: categoryIds } }, select: { id: true } }),
    prisma.tag.findMany({ where: { id: { in: [...validTagIds] } }, select: { id: true } }),
  ]);
  if (!admin || categories.length !== categoryIds.length || tags.length !== validTagIds.size) {
    throw new Error("缺少管理员或基础分类/标签，请先运行 npm run db:seed。");
  }

  const ids = new Set<string>();
  const names = new Set<string>();
  const ghUrls = new Set<string>();
  const tagRows: { resourceId: string; tagId: string }[] = [];

  for (const item of REFERENCE_CANDIDATES) {
    validateCandidate(item);
    if (ids.has(item.id)) throw new Error(`id 重复：${item.id}`);
    ids.add(item.id);
    const nk = item.name.toLowerCase();
    if (names.has(nk)) throw new Error(`名称重复：${item.name}`);
    names.add(nk);
    if (item.githubUrl) {
      const gk = item.githubUrl.toLowerCase().replace(/\/+$/, "");
      if (ghUrls.has(gk)) throw new Error(`仓库重复：${item.githubUrl}`);
      ghUrls.add(gk);
    }
    for (const tagId of item.tags) {
      if (!validTagIds.has(tagId)) throw new Error(`${item.id} 非法标签：${tagId}`);
      tagRows.push({ resourceId: item.id, tagId });
    }

    await prisma.resource.upsert({
      where: { id: item.id },
      update: {},
      create: {
        id: item.id,
        name: item.name,
        tagline: item.tagline,
        description: item.description,
        categoryId: item.categoryId,
        resourceType: item.resourceType as (typeof RESOURCE_TYPES)[number],
        platforms: item.platforms,
        licenseType: item.licenseType,
        isOpenSource: item.isOpenSource,
        version: item.version,
        officialUrl: item.officialUrl,
        githubUrl: item.githubUrl,
        downloadUrl: item.downloadUrl,
        docsUrl: item.docsUrl,
        tutorialUrl: item.tutorialUrl,
        iconUrl: item.iconUrl,
        coverUrl: item.coverUrl,
        submitterId: ADMIN_ID,
        status: "pending",
        reviewNote: null,
        reviewedById: null,
        reviewedAt: null,
        reportStatus: "none",
        featured: false,
        pinned: false,
      },
    });
  }

  // createMany + skipDuplicates 保证标签关联幂等且高效
  for (let i = 0; i < tagRows.length; i += 500) {
    await prisma.resourceTag.createMany({
      data: tagRows.slice(i, i + 500),
      skipDuplicates: true,
    });
  }

  console.log(
    `Reference expansion seed completed: ${ids.size} upserted (idempotent, status=pending on create).`,
  );
  return ids.size;
}
