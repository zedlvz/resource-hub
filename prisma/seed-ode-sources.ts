import { PrismaClient } from "@prisma/client";

import {
  adminDownloadSourceCreateSchema,
  parseOdeParams,
  validateSourcePolicy,
} from "../lib/downloads/source-policy";

/**
 * 已人工核验的 ODE 商城干净 Windows 官方安装包线路。
 * 筛选口径：与站内资源同名或官方别名 + 官方域名一致 + 非游戏/Mac 目录 + 文件列表非 game
 * 且排除所有 Repack / 破解 / 修改版 / Enhanced 魔改文件名，只挑官方原版 exe/msi 并用 filePath 精确钉住。
 * 只存 ODE 非敏感参数（articleId + filePath），不存网盘链接、不存 Cookie。
 */
const ODE_SOURCES = [
  {
    resourceId: "00000000-0000-4000-8000-000000020001",
    expectedName: "Microsoft PowerToys",
    fileName: "PowerToysUserSetup-0.97.1-x64.exe",
    fileSizeBytes: 399614120,
    articleId: 100601,
    path: "FiWHMwFSgllTn9TzxVLFNQZyl-OgjIIPU/FkLIEK8WOuhZiiA7CCAlLxIV2MAOyDq-W",
  },
  {
    resourceId: "00000000-0000-4000-8000-000000020012",
    expectedName: "ShareX",
    fileName: "ShareX-20.0.4-setup-x64.exe",
    fileSizeBytes: 121519316,
    articleId: 100608,
    path: "FsUhbqd9vws1WYiDs9FtGeaSMb4Go79dN/Fkjp5yewxiBwzEUZ0cmtE6Yf-TeGbsZ2c",
  },
  {
    resourceId: "00000000-0000-4000-8000-000000010004",
    expectedName: "Blender",
    fileName: "blender-5.0.0-windows-x64.msi",
    fileSizeBytes: 373547008,
    articleId: 33124,
    path: "DFcQ0KHeAFYA1611iptRY1EL0772024030118124255n/FoMv8lZkoJwdEO4kigupNXLUPyL3uqDKH",
  },
  {
    resourceId: "00000000-0000-4000-8000-000000030510",
    expectedName: "FreeCAD",
    fileName: "FreeCAD 1.0.2 x64.exe",
    fileSizeBytes: 428219632,
    articleId: 87354,
    path: "FpoVrNr2yrSZOSGmEw9dCfbNBXx7KMrim/FjYk6aa2ss1A9eRjCK_FKmJhNDkHaLKbQ",
  },
  {
    resourceId: "00000000-0000-4000-8000-000000020016",
    expectedName: "ImageGlass",
    fileName: "ImageGlass_9.4.1.15_x64.msi",
    fileSizeBytes: 143387648,
    articleId: 64793,
    path: "DFcQ0KHeAFYA1611iptRY1EL05420241209215433yrd/Fpq5hGHfh5VcgDohQw_pHdLNqVTAAYfDX",
  },
  {
    resourceId: "00000000-0000-4000-8000-000000020036",
    expectedName: "MarkText",
    fileName: "marktext-win-x64-0.19.1-setup.exe",
    fileSizeBytes: 110831845,
    articleId: 120329,
    path: "FqkShO3e3dbL2uqaOBOZNbb-AlRMAN2Ay/Fn457l--LSVHLwJIvPzdCJIpKT7-YC1zR",
  },
] as const;

export async function seedOdeSources(prisma: PrismaClient): Promise<number> {
  let created = 0;
  for (const item of ODE_SOURCES) {
    const resource = await prisma.resource.findUnique({
      where: { id: item.resourceId },
      select: { id: true, name: true, status: true },
    });
    if (!resource || resource.status !== "approved" || resource.name !== item.expectedName) {
      throw new Error(
        `ODE 线路资源校验失败：${item.expectedName} (${item.resourceId}) 不存在或未通过审核`,
      );
    }

    // 幂等：同资源同 articleId 的 ODE 源已存在则跳过，不覆盖后台后续修改
    const existingSources = await prisma.downloadSource.findMany({
      where: { resourceId: item.resourceId, provider: "ODE" },
      select: { odeParams: true },
    });
    const exists = existingSources.some(
      (s) => Number(parseOdeParams(s.odeParams).articleId) === item.articleId,
    );
    if (exists) continue;

    const input = adminDownloadSourceCreateSchema.parse({
      resourceId: item.resourceId,
      provider: "ODE",
      title: `${item.expectedName} 官方安装包`,
      odeParams: {
        articleId: item.articleId,
        route: 0,
        filePath: item.path,
        fileName: item.fileName,
      },
      fileSizeBytes: item.fileSizeBytes,
      autoExtract: true,
      autoClean: true,
      isGreenSoftware: false,
      manualOnly: false,
      enabled: true,
      priority: 10,
    });
    const policy = validateSourcePolicy({
      provider: "ODE",
      panType: input.panType ?? null,
      manualOnly: input.manualOnly ?? false,
      odeParams: input.odeParams ?? undefined,
    });
    if (!policy.ok) throw new Error(`ODE 线路策略校验失败：${policy.message}`);

    await prisma.downloadSource.create({
      data: {
        resourceId: item.resourceId,
        provider: "ODE",
        title: input.title,
        odeParams: {
          articleId: item.articleId,
          route: 0,
          filePath: item.path,
          fileName: item.fileName,
        },
        fileSizeBytes: BigInt(item.fileSizeBytes),
        autoExtract: input.autoExtract ?? true,
        autoClean: input.autoClean ?? true,
        isGreenSoftware: false,
        manualOnly: false,
        priority: input.priority ?? 10,
        enabled: true,
      },
    });
    created++;
  }
  return created;
}

async function mainStandalone() {
  const prisma = new PrismaClient();
  try {
    const created = await seedOdeSources(prisma);
    const total = await prisma.downloadSource.count({ where: { provider: "ODE" } });
    console.log(`ODE 线路种子完成：新增 ${created} 条，当前 ODE 线路共 ${total} 条。`);
  } finally {
    await prisma.$disconnect();
  }
}

if (process.argv[1] && /seed-ode-sources\.(ts|js)$/.test(process.argv[1])) {
  mainStandalone().catch((error: unknown) => {
    console.error(error);
    process.exit(1);
  });
}
