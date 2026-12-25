import { PrismaClient } from "@prisma/client";
import { hash } from "bcryptjs";

import { seedGithubExpansion } from "./seed-github-expansion";
import { seedPendingResources } from "./seed-pending";
import { seedPendingTutorials } from "./seed-pending-tutorials";
import { seedReferenceExpansion } from "./seed-reference-expansion";

/**
 * 生产环境干净初始化脚本（区别于含演示数据的 prisma/seed.ts）：
 * - 只创建 1 个真实管理员 + 10 个分类 + 6 个标签 + 四组 6C 候选资源（全部 pending，待后台审核）；
 * - 不创建 alice/bob 等测试假用户，不创建演示资源、假评分/收藏/举报/浏览记录；
 * - 幂等：重复执行不会重复建数据；已设置密码的管理员不会被覆盖密码。
 *
 * 运行方式（仅在受控本机执行，连接生产 Neon DATABASE_URL）：
 *   ADMIN_INIT_EMAIL=... PROD_ADMIN_INITIAL_PASSWORD=... npx tsx prisma/seed-production.ts
 */

const prisma = new PrismaClient();

const ADMIN_ID = "00000000-0000-4000-8000-000000000001";

const CATEGORIES = [
  {
    id: "00000000-0000-4000-8000-000000000011",
    name: "好用软件",
    slug: "software",
    sort: 1,
    isFeatured: true,
  },
  {
    id: "00000000-0000-4000-8000-000000000012",
    name: "浏览器插件",
    slug: "browser-extensions",
    sort: 2,
    isFeatured: true,
  },
  {
    id: "00000000-0000-4000-8000-000000000013",
    name: "AI 工具",
    slug: "ai-tools",
    sort: 3,
    isFeatured: true,
  },
  {
    id: "00000000-0000-4000-8000-000000000014",
    name: "插件",
    slug: "doubao-plugins",
    sort: 4,
    isFeatured: false,
  },
  {
    id: "00000000-0000-4000-8000-000000000015",
    name: "Skill",
    slug: "doubao-skills",
    sort: 5,
    isFeatured: false,
  },
  {
    id: "00000000-0000-4000-8000-000000000016",
    name: "MCP",
    slug: "mcp",
    sort: 6,
    isFeatured: true,
  },
  {
    id: "00000000-0000-4000-8000-000000000017",
    name: "开源项目",
    slug: "opensource",
    sort: 7,
    isFeatured: true,
  },
  {
    id: "00000000-0000-4000-8000-000000000018",
    name: "脚本",
    slug: "scripts",
    sort: 8,
    isFeatured: false,
  },
  {
    id: "00000000-0000-4000-8000-000000000019",
    name: "教程",
    slug: "tutorials",
    sort: 9,
    isFeatured: false,
  },
  {
    id: "00000000-0000-4000-8000-00000000001a",
    name: "其他",
    slug: "others",
    sort: 10,
    isFeatured: false,
  },
] as const;

const TAGS = [
  { id: "00000000-0000-4000-8000-000000000021", name: "开源", slug: "open-source" },
  { id: "00000000-0000-4000-8000-000000000022", name: "开发", slug: "development" },
  { id: "00000000-0000-4000-8000-000000000023", name: "免费", slug: "free" },
  { id: "00000000-0000-4000-8000-000000000024", name: "跨平台", slug: "cross-platform" },
  { id: "00000000-0000-4000-8000-000000000025", name: "自动化", slug: "automation" },
  { id: "00000000-0000-4000-8000-000000000026", name: "浏览器", slug: "browser" },
] as const;

async function main() {
  const adminEmail = process.env.ADMIN_INIT_EMAIL?.trim().toLowerCase();
  if (!adminEmail) {
    throw new Error("缺少环境变量 ADMIN_INIT_EMAIL（请填管理员真实邮箱）");
  }

  const existingAdmin = await prisma.user.findUnique({
    where: { id: ADMIN_ID },
    select: { id: true, passwordHash: true },
  });
  const existingByEmail = await prisma.user.findUnique({
    where: { email: adminEmail },
    select: { id: true, passwordHash: true },
  });

  if (!existingAdmin?.passwordHash && !existingByEmail?.passwordHash) {
    const initialPassword = process.env.PROD_ADMIN_INITIAL_PASSWORD ?? "";
    if (initialPassword.length < 8 || initialPassword.length > 128) {
      throw new Error("首次设置管理员密码需提供 PROD_ADMIN_INITIAL_PASSWORD（8–128 位）");
    }
    const passwordHash = await hash(initialPassword, 12);
    if (existingByEmail) {
      await prisma.user.update({
        where: { id: existingByEmail.id },
        data: {
          role: "admin",
          status: "active",
          emailVerified: true,
          passwordHash,
        },
      });
      console.log("已存在同邮箱用户：已升级为管理员并设置初始密码。");
    } else {
      await prisma.user.upsert({
        where: { id: ADMIN_ID },
        update: {
          email: adminEmail,
          role: "admin",
          status: "active",
          emailVerified: true,
          passwordHash,
        },
        create: {
          id: ADMIN_ID,
          email: adminEmail,
          nickname: "站点管理员",
          role: "admin",
          emailVerified: true,
          status: "active",
          passwordHash,
        },
      });
      console.log("已创建初始管理员并写入密码哈希。");
    }
  } else {
    console.log("管理员已存在且已设置密码：跳过密码覆盖。");
  }

  for (const category of CATEGORIES) {
    await prisma.category.upsert({
      where: { id: category.id },
      update: {},
      create: category,
    });
  }

  for (const tag of TAGS) {
    await prisma.tag.upsert({
      where: { id: tag.id },
      update: {},
      create: tag,
    });
  }

  await seedPendingResources(prisma);
  await seedPendingTutorials(prisma);
  await seedGithubExpansion(prisma);
  await seedReferenceExpansion(prisma);

  const [userCount, adminCount, categoryCount, tagCount, resourceCount, pendingCount] =
    await Promise.all([
      prisma.user.count(),
      prisma.user.count({ where: { role: "admin" } }),
      prisma.category.count(),
      prisma.tag.count(),
      prisma.resource.count(),
      prisma.resource.count({ where: { status: "pending" } }),
    ]);

  console.log(
    `Production seed done: users=${userCount} (admin=${adminCount}), categories=${categoryCount}, tags=${tagCount}, resources=${resourceCount} (pending=${pendingCount}).`,
  );
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (error: unknown) => {
    console.error(error instanceof Error ? error.message : error);
    await prisma.$disconnect();
    process.exit(1);
  });
