import type { ResourceType } from "@prisma/client";
import { PLATFORMS } from "../../lib/validation";

export type Platform = (typeof PLATFORMS)[number];

// 与 prisma/seed.ts 既有分类、标签、管理员 ID 保持一致；不改动既有 6 条示例。
export const ID = {
  admin: "00000000-0000-4000-8000-000000000001",
  catSoftware: "00000000-0000-4000-8000-000000000011",
  catBrowserExt: "00000000-0000-4000-8000-000000000012",
  catAiTool: "00000000-0000-4000-8000-000000000013",
  catDoubaoSkill: "00000000-0000-4000-8000-000000000015",
  catMcp: "00000000-0000-4000-8000-000000000016",
  catOpensource: "00000000-0000-4000-8000-000000000017",
  catTutorial: "00000000-0000-4000-8000-000000000019",
  tagOss: "00000000-0000-4000-8000-000000000021",
  tagDev: "00000000-0000-4000-8000-000000000022",
  tagFree: "00000000-0000-4000-8000-000000000023",
  tagCross: "00000000-0000-4000-8000-000000000024",
  tagAuto: "00000000-0000-4000-8000-000000000025",
  tagBrowser: "00000000-0000-4000-8000-000000000026",
} as const;

export type Candidate = {
  code: string;
  name: string;
  tagline: string;
  description: string;
  categoryId: string;
  resourceType: ResourceType;
  platforms: Platform[];
  licenseType: string | null;
  isOpenSource: boolean;
  // Resource.officialUrl 在 schema 中为非空 String，禁止改 schema；待核项用空字符串表示留空。
  officialUrl: string;
  githubUrl?: string;
  docsUrl?: string;
  downloadUrl?: string;
  tutorialUrl?: string;
  tags: string[];
};

export const TUTORIAL_D1 = "https://www.bilibili.com/video/BV1zHHyzaE1p";
export const SKILL_DEPLOY =
  "通用部署：将包含 SKILL.md 的 skill 文件夹放入 Agent 技能目录（如 .user_skills/），重新加载会话后按触发词调用。";
