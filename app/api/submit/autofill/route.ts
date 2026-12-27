import { NextResponse } from "next/server";
import { z } from "zod";

import { apiError, readJson, requireUser } from "@/lib/api";
import { prisma } from "@/lib/db";
import {
  CATEGORY_TYPE_MAP,
  buildNeutralDescription,
  inferCategoryFromText,
  inferPlatformsFromText,
  isBannedResourceText,
  sanitizePlainText,
  type AutofillDraftPayload,
  type AutofillMatchSource,
  type Platform,
} from "@/lib/submit-autofill";
import {
  fetchGithubRepo,
  fetchWebsiteMetaSafe,
  findOfficialSiteByName,
  parseGithubRepoUrl,
  searchBestGithubRepo,
  translateToChinese,
  type GithubRepoInfo,
} from "@/lib/submit-autofill-server";
import {
  PLATFORMS,
  RESOURCE_TYPES,
  isSafeUrl,
  normalizeUrl,
  urlDuplicateKey,
} from "@/lib/validation";

export const runtime = "nodejs";

// 简单内存限流：每个用户 60 秒内最多触发 12 次外部元数据识别，防止接口被当爬虫滥用
const RATE_WINDOW_MS = 60_000;
const RATE_MAX = 12;
const rateBuckets = new Map<string, number[]>();

function checkRateLimit(userId: string): boolean {
  const now = Date.now();
  const recent = (rateBuckets.get(userId) ?? []).filter((t) => now - t < RATE_WINDOW_MS);
  if (recent.length >= RATE_MAX) {
    rateBuckets.set(userId, recent);
    return false;
  }
  recent.push(now);
  rateBuckets.set(userId, recent);
  return true;
}

const autofillRequestSchema = z.object({
  cleanName: z.string().trim().min(1, "请提供软件名称").max(80),
  platformsHint: z.array(z.enum(PLATFORMS)).max(PLATFORMS.length).default([]),
  categoryHint: z.string().trim().max(40).nullable().optional(),
  taglineHint: z.string().trim().max(200).nullable().optional(),
  versionHint: z.string().trim().max(40).nullable().optional(),
  licenseHint: z.string().trim().max(40).nullable().optional(),
  officialUrlHint: z.string().trim().max(500).nullable().optional(),
});

export async function POST(request: Request) {
  const user = await requireUser();
  if (!user) return apiError("UNAUTHORIZED", "请先登录", 401);
  if (!checkRateLimit(user.id)) {
    return apiError("RATE_LIMITED", "识别操作太频繁，请约 1 分钟后再试", 429);
  }

  const parsed = autofillRequestSchema.safeParse(await readJson(request));
  if (!parsed.success) {
    return apiError("VALIDATION", parsed.error.issues[0]?.message ?? "识别参数不合法", 400);
  }
  const input = parsed.data;
  const warnings: string[] = [];

  const manualUrl = input.officialUrlHint?.trim() || "";
  if (manualUrl && !isSafeUrl(manualUrl)) {
    return apiError("LINK_INVALID", "链接仅允许公网 http/https 地址，禁止内网与本地地址", 400);
  }

  let repo: GithubRepoInfo | null = null;
  let websiteTitle: string | null = null;
  let websiteDesc: string | null = null;
  let officialUrl = "";
  let githubUrl: string | null = null;
  let matchSource: AutofillMatchSource = "local";

  if (manualUrl) {
    officialUrl = normalizeUrl(manualUrl) ?? manualUrl;
    const directRepo = parseGithubRepoUrl(manualUrl);
    if (directRepo) {
      repo = await fetchGithubRepo(directRepo.owner, directRepo.repo);
      if (repo) {
        githubUrl = repo.htmlUrl;
        matchSource = "github";
      } else {
        warnings.push(
          "已填入你提供的 GitHub 链接，但未能从 GitHub 接口读取到仓库详情（可能是私有仓库或接口限流）。",
        );
      }
    } else {
      const { meta, error } = await fetchWebsiteMetaSafe(manualUrl);
      if (meta) {
        websiteTitle = meta.title;
        websiteDesc = meta.description;
        matchSource = "website";
        if (meta.githubUrl) {
          const found = parseGithubRepoUrl(meta.githubUrl);
          if (found) {
            repo = await fetchGithubRepo(found.owner, found.repo);
            if (repo) githubUrl = repo.htmlUrl;
          }
        }
      } else if (error) {
        warnings.push(`${error}；已保留你填写的官网链接，可直接在下方修改名称与简介。`);
      }
    }
  } else {
    repo = await searchBestGithubRepo(input.cleanName);
    if (repo) {
      officialUrl = repo.homepage || repo.htmlUrl;
      githubUrl = repo.htmlUrl;
      matchSource = "github";
    } else if (!input.categoryHint || input.categoryHint === "software") {
      const site = await findOfficialSiteByName(input.cleanName);
      if (site) {
        officialUrl = site.url;
        websiteTitle = site.title;
        websiteDesc = site.description;
        matchSource = "website";
      }
    }
  }

  const websiteShortName = websiteTitle
    ? sanitizePlainText(websiteTitle.split(/[-_|–—]/)[0], 120)
    : "";
  const nameCandidate =
    (matchSource === "website" ? websiteShortName : "") ||
    (repo?.name ? sanitizePlainText(repo.name, 120) : "") ||
    websiteShortName ||
    sanitizePlainText(input.cleanName, 120) ||
    "未命名资源";

  if (isBannedResourceText(`${nameCandidate} ${repo?.description ?? ""} ${websiteDesc ?? ""}`)) {
    return apiError(
      "VALIDATION",
      "该资源命中不支持收录的关键词（如破解、翻墙、色情或赌博类），无法自动填充",
      400,
    );
  }

  const textBlob =
    matchSource === "github"
      ? `${repo?.topics.join(" ") ?? ""} ${repo?.description ?? ""} ${websiteDesc ?? ""} ${input.cleanName}`
      : `${websiteTitle ?? ""} ${websiteDesc ?? ""} ${input.cleanName} ${input.taglineHint ?? ""}`;
  const fallbackSlug =
    input.categoryHint && CATEGORY_TYPE_MAP[input.categoryHint]
      ? input.categoryHint
      : matchSource === "github"
        ? "opensource"
        : "software";
  const inferred =
    !manualUrl && input.categoryHint && CATEGORY_TYPE_MAP[input.categoryHint]
      ? {
          categorySlug: input.categoryHint,
          resourceType: CATEGORY_TYPE_MAP[input.categoryHint],
        }
      : inferCategoryFromText(textBlob, fallbackSlug);

  const platforms = new Set<Platform>(input.platformsHint);
  for (const p of inferPlatformsFromText(textBlob)) {
    platforms.add(p);
  }
  if (inferred.resourceType === "tutorial") {
    platforms.delete("iOS");
  }
  const finalPlatforms: Platform[] = platforms.size > 0 ? [...platforms] : ["Web"];

  // 数据库中必须真实存在的分类才返回给前端
  const dbCategory = await prisma.category.findUnique({ where: { slug: inferred.categorySlug } });
  const fallbackCategory = await prisma.category.findUnique({ where: { slug: "software" } });
  const categorySlug = dbCategory ? inferred.categorySlug : fallbackCategory?.slug || "software";
  const resourceType = dbCategory ? inferred.resourceType : "software";

  const cleanRepoDesc =
    repo?.description && repo.description.length >= 12 ? repo.description : null;
  const cleanWebDesc = websiteDesc && websiteDesc.length >= 15 ? websiteDesc : null;
  const cleanHint = input.taglineHint && input.taglineHint.length >= 8 ? input.taglineHint : null;
  const rawTagline =
    (matchSource === "website" ? cleanWebDesc || cleanRepoDesc : cleanRepoDesc || cleanWebDesc) ||
    cleanHint ||
    `${nameCandidate}（支持 ${finalPlatforms.join(" / ")} 的工具资源）`;
  const repoDescZh =
    matchSource === "github" && repo?.description
      ? await translateToChinese(repo.description)
      : null;
  const taglineTranslated =
    repoDescZh && rawTagline === repo?.description
      ? repoDescZh
      : await translateToChinese(rawTagline);
  const tagline = sanitizePlainText(taglineTranslated, 200);
  const sourceNote =
    matchSource === "github" && repo
      ? `根据公开仓库 ${repo.htmlUrl} 的公开信息自动整理。`
      : matchSource === "website"
        ? `根据官网 ${officialUrl} 的公开标题与简介自动整理。`
        : "根据本地文件名在浏览器本地解析，暂未自动匹配到公开仓库或官网。";

  const draft: AutofillDraftPayload = {
    name: nameCandidate.slice(0, 120),
    tagline: tagline.length >= 4 ? tagline : `${nameCandidate} 工具资源`.slice(0, 200),
    description: buildNeutralDescription(nameCandidate, finalPlatforms, sourceNote).slice(0, 10000),
    categorySlug,
    resourceType: (RESOURCE_TYPES as readonly string[]).includes(resourceType)
      ? resourceType
      : CATEGORY_TYPE_MAP[categorySlug],
    platforms: finalPlatforms,
    licenseType:
      matchSource === "github"
        ? repo?.license || input.licenseHint || null
        : input.licenseHint || null,
    isOpenSource: matchSource === "github" && Boolean(repo),
    version:
      matchSource === "github"
        ? repo?.version || input.versionHint || null
        : input.versionHint || null,
    officialUrl: officialUrl && isSafeUrl(officialUrl) ? officialUrl : "",
    githubUrl: githubUrl && isSafeUrl(githubUrl) ? githubUrl : null,
  };

  if (matchSource === "github" && repo?.description && repoDescZh) {
    draft.description = [
      repoDescZh,
      "",
      sourceNote,
      `开源许可：${draft.licenseType || "详见仓库说明"}`,
    ].join("\n");
  }

  let alreadyCollectedName: string | null = null;
  if (draft.officialUrl || draft.githubUrl) {
    const keys = new Set(
      [draft.officialUrl, draft.githubUrl]
        .map((u) => (u ? urlDuplicateKey(u) : null))
        .filter(Boolean),
    );
    const existing = await prisma.resource.findMany({
      where: { status: { not: "deleted" } },
      select: { officialUrl: true, githubUrl: true, name: true },
    });
    const hit = existing.find((item) => {
      const officialKey = urlDuplicateKey(item.officialUrl);
      const ghKey = item.githubUrl ? urlDuplicateKey(item.githubUrl) : null;
      return keys.has(officialKey) || (ghKey !== null && keys.has(ghKey));
    });
    if (hit) alreadyCollectedName = hit.name;
  }

  if (!draft.officialUrl) {
    warnings.push(
      "为避免误配到其他同名软件，未自动填入未经确认的仓库链接。请补一条该软件的公网链接（官网 / 下载页 / GitHub），可点「按链接补全简介」自动读取介绍。",
    );
  }

  return NextResponse.json({ draft, matchSource, warnings, alreadyCollectedName });
}
