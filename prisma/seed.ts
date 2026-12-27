import { PrismaClient } from "@prisma/client";
import { seedPendingResources } from "./seed-pending";
import { seedPendingTutorials } from "./seed-pending-tutorials";
import { seedGithubExpansion } from "./seed-github-expansion";
import { seedReferenceExpansion } from "./seed-reference-expansion";
import { seedOdeSources } from "./seed-ode-sources";

const prisma = new PrismaClient();

const ID = {
  admin: "00000000-0000-4000-8000-000000000001",
  alice: "00000000-0000-4000-8000-000000000002",
  bob: "00000000-0000-4000-8000-000000000003",
  catSoftware: "00000000-0000-4000-8000-000000000011",
  catBrowserExt: "00000000-0000-4000-8000-000000000012",
  catAiTool: "00000000-0000-4000-8000-000000000013",
  catDoubaoPlugin: "00000000-0000-4000-8000-000000000014",
  catDoubaoSkill: "00000000-0000-4000-8000-000000000015",
  catMcp: "00000000-0000-4000-8000-000000000016",
  catOpensource: "00000000-0000-4000-8000-000000000017",
  catScript: "00000000-0000-4000-8000-000000000018",
  catTutorial: "00000000-0000-4000-8000-000000000019",
  catOther: "00000000-0000-4000-8000-00000000001a",
  tagOss: "00000000-0000-4000-8000-000000000021",
  tagDev: "00000000-0000-4000-8000-000000000022",
  tagFree: "00000000-0000-4000-8000-000000000023",
  tagCross: "00000000-0000-4000-8000-000000000024",
  tagAuto: "00000000-0000-4000-8000-000000000025",
  tagBrowser: "00000000-0000-4000-8000-000000000026",
  resVscode: "00000000-0000-4000-8000-000000000031",
  resPlaywright: "00000000-0000-4000-8000-000000000032",
  resMcp: "00000000-0000-4000-8000-000000000033",
  resUblock: "00000000-0000-4000-8000-000000000034",
  resPending: "00000000-0000-4000-8000-000000000035",
  resRejected: "00000000-0000-4000-8000-000000000036",
} as const;

const T = (value: string): Date => new Date(value);

async function main() {
  // 初始管理员邮箱由运行环境注入（ADMIN_INIT_EMAIL），未设置时回退示例地址；不写死默认密码。
  const adminEmail = process.env.ADMIN_INIT_EMAIL?.trim() || "admin@example.com";

  // 示例用户不写死任何密码哈希；阶段二实现首次登录设置密码与密码校验。
  const users = [
    {
      id: ID.admin,
      email: adminEmail,
      nickname: "站点管理员",
      role: "admin" as const,
      emailVerified: true,
      status: "active" as const,
    },
    {
      id: ID.alice,
      email: "alice@example.com",
      nickname: "林知秋",
      role: "user" as const,
      emailVerified: true,
      status: "active" as const,
    },
    {
      id: ID.bob,
      email: "bob@example.com",
      nickname: "陈默",
      role: "user" as const,
      emailVerified: false,
      status: "active" as const,
    },
  ];

  for (const user of users) {
    await prisma.user.upsert({
      where: { id: user.id },
      update: {},
      create: { ...user, passwordHash: null },
    });
  }

  const categories = [
    { id: ID.catSoftware, name: "好用软件", slug: "software", sort: 1, isFeatured: true },
    {
      id: ID.catBrowserExt,
      name: "浏览器插件",
      slug: "browser-extensions",
      sort: 2,
      isFeatured: true,
    },
    { id: ID.catAiTool, name: "AI 工具", slug: "ai-tools", sort: 3, isFeatured: true },
    {
      id: ID.catDoubaoPlugin,
      name: "插件",
      slug: "doubao-plugins",
      sort: 4,
      isFeatured: false,
    },
    {
      id: ID.catDoubaoSkill,
      name: "Skill",
      slug: "doubao-skills",
      sort: 5,
      isFeatured: false,
    },
    { id: ID.catMcp, name: "MCP", slug: "mcp", sort: 6, isFeatured: true },
    { id: ID.catOpensource, name: "开源项目", slug: "opensource", sort: 7, isFeatured: true },
    { id: ID.catScript, name: "脚本", slug: "scripts", sort: 8, isFeatured: false },
    { id: ID.catTutorial, name: "教程", slug: "tutorials", sort: 9, isFeatured: false },
    { id: ID.catOther, name: "其他", slug: "others", sort: 10, isFeatured: false },
  ];

  for (const category of categories) {
    await prisma.category.upsert({ where: { id: category.id }, update: {}, create: category });
  }

  const tags = [
    { id: ID.tagOss, name: "开源", slug: "open-source" },
    { id: ID.tagDev, name: "开发", slug: "development" },
    { id: ID.tagFree, name: "免费", slug: "free" },
    { id: ID.tagCross, name: "跨平台", slug: "cross-platform" },
    { id: ID.tagAuto, name: "自动化", slug: "automation" },
    { id: ID.tagBrowser, name: "浏览器", slug: "browser" },
  ];

  for (const tag of tags) {
    await prisma.tag.upsert({ where: { id: tag.id }, update: {}, create: tag });
  }

  const reviewedAt = T("2026-12-20T08:00:00Z");
  const resources = [
    {
      id: ID.resVscode,
      name: "Visual Studio Code",
      tagline: "轻量且强大的跨平台代码编辑器",
      description:
        "微软开源的代码编辑器，支持扩展生态、调试、Git 集成与多语言开发。仅收录官网与开源仓库链接。",
      categoryId: ID.catSoftware,
      resourceType: "software" as const,
      platforms: ["Windows", "macOS", "Linux"],
      licenseType: "MIT",
      isOpenSource: true,
      version: "1.97.0",
      officialUrl: "https://code.visualstudio.com/",
      githubUrl: "https://github.com/microsoft/vscode",
      docsUrl: "https://code.visualstudio.com/docs",
      downloadUrl: "https://code.visualstudio.com/Download",
      iconUrl: "https://code.visualstudio.com/favicon.ico",
      submitterId: ID.alice,
      status: "approved" as const,
      reviewedById: ID.admin,
      reviewedAt,
      viewsCount: 3,
      favoritesCount: 2,
      ratingAvg: "5.00",
      ratingCount: 2,
      reportStatus: "none" as const,
      featured: true,
      pinned: true,
      createdAt: T("2026-12-18T10:00:00Z"),
      updatedAt: reviewedAt,
    },
    {
      id: ID.resPlaywright,
      name: "Playwright",
      tagline: "跨浏览器端到端自动化测试框架",
      description:
        "微软开源的浏览器自动化工具，支持 Chromium、Firefox、WebKit，常用于端到端测试与自动化脚本。",
      categoryId: ID.catOpensource,
      resourceType: "opensource" as const,
      platforms: ["Windows", "macOS", "Linux", "Web"],
      licenseType: "Apache-2.0",
      isOpenSource: true,
      version: "1.49.0",
      officialUrl: "https://playwright.dev/",
      githubUrl: "https://github.com/microsoft/playwright",
      docsUrl: "https://playwright.dev/docs/intro",
      submitterId: ID.bob,
      status: "approved" as const,
      reviewedById: ID.admin,
      reviewedAt,
      viewsCount: 2,
      favoritesCount: 1,
      ratingAvg: "4.50",
      ratingCount: 2,
      reportStatus: "handled" as const,
      featured: true,
      pinned: false,
      createdAt: T("2026-12-18T11:00:00Z"),
      updatedAt: reviewedAt,
    },
    {
      id: ID.resMcp,
      name: "Model Context Protocol",
      tagline: "连接 AI 应用与外部数据源的开放协议",
      description:
        "开放协议与 SDK 集合，帮助 AI 应用以统一方式接入工具与数据源，包含规范文档与开源参考实现。",
      categoryId: ID.catMcp,
      resourceType: "mcp" as const,
      platforms: ["Windows", "macOS", "Linux", "Web"],
      licenseType: "MIT",
      isOpenSource: true,
      officialUrl: "https://modelcontextprotocol.io/",
      githubUrl: "https://github.com/modelcontextprotocol",
      docsUrl: "https://modelcontextprotocol.io/docs",
      submitterId: ID.alice,
      status: "approved" as const,
      reviewedById: ID.admin,
      reviewedAt,
      viewsCount: 1,
      favoritesCount: 0,
      ratingAvg: "4.50",
      ratingCount: 2,
      reportStatus: "none" as const,
      featured: false,
      pinned: false,
      createdAt: T("2026-12-19T09:00:00Z"),
      updatedAt: reviewedAt,
    },
    {
      id: ID.resUblock,
      name: "uBlock Origin",
      tagline: "开源、轻量的浏览器内容过滤器",
      description: "开源浏览器扩展，用于过滤广告与跟踪器，不收集用户浏览数据。",
      categoryId: ID.catBrowserExt,
      resourceType: "plugin" as const,
      platforms: ["Windows", "macOS", "Linux", "Web"],
      licenseType: "GPL-3.0",
      isOpenSource: true,
      officialUrl: "https://github.com/gorhill/uBlock",
      docsUrl: "https://github.com/gorhill/uBlock/wiki",
      submitterId: ID.bob,
      status: "approved" as const,
      reviewedById: ID.admin,
      reviewedAt,
      viewsCount: 1,
      favoritesCount: 0,
      ratingAvg: null,
      ratingCount: 0,
      reportStatus: "none" as const,
      featured: false,
      pinned: false,
      createdAt: T("2026-12-19T12:00:00Z"),
      updatedAt: reviewedAt,
    },
    {
      id: ID.resPending,
      name: "待审核示例工具",
      tagline: "用于演示 pending 状态的项目",
      description: "仅本人与管理员可见的待审核示例记录，不属于公开展示内容。",
      categoryId: ID.catAiTool,
      resourceType: "ai_tool" as const,
      platforms: ["Web"],
      officialUrl: "https://example.org/pending-tool",
      submitterId: ID.alice,
      status: "pending" as const,
      reportStatus: "pending" as const,
      createdAt: T("2026-12-21T10:00:00Z"),
      updatedAt: T("2026-12-21T10:00:00Z"),
    },
    {
      id: ID.resRejected,
      name: "被驳回示例教程",
      tagline: "用于演示驳回原因与重新提交流程",
      description: "示例教程记录，因链接与内容不匹配被驳回，仅本人与管理员可见。",
      categoryId: ID.catTutorial,
      resourceType: "tutorial" as const,
      platforms: ["Web"],
      officialUrl: "https://example.org/rejected-tutorial",
      submitterId: ID.bob,
      status: "rejected" as const,
      reviewNote: "官网链接与教程内容不一致，请核对后重新提交。",
      reviewedById: ID.admin,
      reviewedAt: T("2026-12-21T14:00:00Z"),
      createdAt: T("2026-12-21T09:00:00Z"),
      updatedAt: T("2026-12-21T14:00:00Z"),
    },
  ];

  for (const resource of resources) {
    await prisma.resource.upsert({ where: { id: resource.id }, update: {}, create: resource });
  }

  const resourceTags = [
    [ID.resVscode, ID.tagOss],
    [ID.resVscode, ID.tagDev],
    [ID.resVscode, ID.tagCross],
    [ID.resVscode, ID.tagFree],
    [ID.resPlaywright, ID.tagOss],
    [ID.resPlaywright, ID.tagDev],
    [ID.resPlaywright, ID.tagAuto],
    [ID.resMcp, ID.tagOss],
    [ID.resMcp, ID.tagDev],
    [ID.resUblock, ID.tagOss],
    [ID.resUblock, ID.tagBrowser],
    [ID.resUblock, ID.tagFree],
  ];

  for (const [resourceId, tagId] of resourceTags) {
    await prisma.resourceTag.upsert({
      where: { resourceId_tagId: { resourceId, tagId } },
      update: {},
      create: { resourceId, tagId },
    });
  }

  const favorites = [
    { id: "00000000-0000-4000-8000-000000000041", userId: ID.alice, resourceId: ID.resVscode },
    { id: "00000000-0000-4000-8000-000000000042", userId: ID.bob, resourceId: ID.resVscode },
    { id: "00000000-0000-4000-8000-000000000043", userId: ID.alice, resourceId: ID.resPlaywright },
  ];

  for (const favorite of favorites) {
    await prisma.favorite.upsert({ where: { id: favorite.id }, update: {}, create: favorite });
  }

  const ratings = [
    {
      id: "00000000-0000-4000-8000-000000000051",
      userId: ID.alice,
      resourceId: ID.resVscode,
      score: 5,
    },
    {
      id: "00000000-0000-4000-8000-000000000052",
      userId: ID.bob,
      resourceId: ID.resVscode,
      score: 5,
    },
    {
      id: "00000000-0000-4000-8000-000000000053",
      userId: ID.alice,
      resourceId: ID.resPlaywright,
      score: 4,
    },
    {
      id: "00000000-0000-4000-8000-000000000054",
      userId: ID.bob,
      resourceId: ID.resPlaywright,
      score: 5,
    },
    {
      id: "00000000-0000-4000-8000-000000000055",
      userId: ID.alice,
      resourceId: ID.resMcp,
      score: 5,
    },
    { id: "00000000-0000-4000-8000-000000000056", userId: ID.bob, resourceId: ID.resMcp, score: 4 },
  ];

  for (const rating of ratings) {
    await prisma.rating.upsert({ where: { id: rating.id }, update: {}, create: rating });
  }

  const reports = [
    {
      id: "00000000-0000-4000-8000-000000000061",
      userId: ID.bob,
      resourceId: ID.resPending,
      reason: "spam" as const,
      detail: "示例举报：待人工复核",
      status: "open" as const,
      createdAt: T("2026-12-22T09:00:00Z"),
      handledAt: null,
      handledById: null,
    },
    {
      id: "00000000-0000-4000-8000-000000000062",
      userId: ID.alice,
      resourceId: ID.resPlaywright,
      reason: "offtopic" as const,
      detail: "示例举报：分类建议调整",
      status: "dismissed" as const,
      handledById: ID.admin,
      createdAt: T("2026-12-20T09:00:00Z"),
      handledAt: T("2026-12-20T10:00:00Z"),
    },
  ];

  for (const report of reports) {
    await prisma.report.upsert({ where: { id: report.id }, update: {}, create: report });
  }

  const auditLogs = [
    {
      id: "00000000-0000-4000-8000-000000000071",
      actorId: ID.admin,
      action: "approve",
      targetType: "resource",
      targetId: ID.resVscode,
      detail: { before: "pending", after: "approved" },
      createdAt: reviewedAt,
    },
    {
      id: "00000000-0000-4000-8000-000000000072",
      actorId: ID.admin,
      action: "reject",
      targetType: "resource",
      targetId: ID.resRejected,
      detail: {
        before: "pending",
        after: "rejected",
        reviewNote: "官网链接与教程内容不一致，请核对后重新提交。",
      },
      createdAt: T("2026-12-21T14:00:00Z"),
    },
    {
      id: "00000000-0000-4000-8000-000000000073",
      actorId: ID.admin,
      action: "report_handle",
      targetType: "report",
      targetId: reports[1].id,
      detail: { before: "open", after: "dismissed" },
      createdAt: T("2026-12-20T10:00:00Z"),
    },
  ];

  for (const log of auditLogs) {
    await prisma.auditLog.upsert({ where: { id: log.id }, update: {}, create: log });
  }

  const views = [
    {
      id: "00000000-0000-4000-8000-000000000081",
      resourceId: ID.resVscode,
      userId: ID.alice,
      ipHash: "sample-hash-01",
      viewedAt: T("2026-12-21T08:00:00Z"),
    },
    {
      id: "00000000-0000-4000-8000-000000000082",
      resourceId: ID.resVscode,
      userId: ID.bob,
      ipHash: "sample-hash-02",
      viewedAt: T("2026-12-21T09:00:00Z"),
    },
    {
      id: "00000000-0000-4000-8000-000000000083",
      resourceId: ID.resVscode,
      userId: null,
      ipHash: "sample-hash-03",
      viewedAt: T("2026-12-21T10:00:00Z"),
    },
    {
      id: "00000000-0000-4000-8000-000000000084",
      resourceId: ID.resPlaywright,
      userId: ID.bob,
      ipHash: "sample-hash-02",
      viewedAt: T("2026-12-21T11:00:00Z"),
    },
    {
      id: "00000000-0000-4000-8000-000000000085",
      resourceId: ID.resPlaywright,
      userId: null,
      ipHash: "sample-hash-04",
      viewedAt: T("2026-12-21T12:00:00Z"),
    },
    {
      id: "00000000-0000-4000-8000-000000000086",
      resourceId: ID.resMcp,
      userId: ID.alice,
      ipHash: "sample-hash-01",
      viewedAt: T("2026-12-22T08:00:00Z"),
    },
    {
      id: "00000000-0000-4000-8000-000000000087",
      resourceId: ID.resUblock,
      userId: null,
      ipHash: "sample-hash-05",
      viewedAt: T("2026-12-22T09:00:00Z"),
    },
  ];

  for (const view of views) {
    await prisma.resourceView.upsert({ where: { id: view.id }, update: {}, create: view });
  }

  await seedPendingResources(prisma);
  await seedPendingTutorials(prisma);
  await seedGithubExpansion(prisma);
  await seedReferenceExpansion(prisma);
  await seedOdeSources(prisma);
}

main()
  .then(async () => {
    await prisma.$disconnect();
    console.log(
      "Seed completed: 3 users, 10 categories, 6 tags, 6 resources, 10 tables populated.",
    );
  })
  .catch(async (error: unknown) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  });
