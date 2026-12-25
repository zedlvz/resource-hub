import { PLATFORMS } from "../../lib/validation";

export type Platform = (typeof PLATFORMS)[number];
export type GroupKind = "software" | "skill" | "plugin_ide" | "plugin_browser";

export interface GithubCandidate {
  code: string;
  group: GroupKind;
  name: string;
  tagline: string;
  platforms: Platform[];
  licenseType: string | null;
  isOpenSource: boolean;
  officialUrl: string;
  githubUrl: string;
  downloadUrl: string | null;
  tags: string[];
  description: string;
}

export const ID = {
  admin: "00000000-0000-4000-8000-000000000001",
  catSoftware: "00000000-0000-4000-8000-000000000011",
  catBrowserExt: "00000000-0000-4000-8000-000000000012",
  catDoubaoPlugin: "00000000-0000-4000-8000-000000000014",
  catDoubaoSkill: "00000000-0000-4000-8000-000000000015",
  tagOss: "00000000-0000-4000-8000-000000000021",
  tagDev: "00000000-0000-4000-8000-000000000022",
  tagFree: "00000000-0000-4000-8000-000000000023",
  tagCross: "00000000-0000-4000-8000-000000000024",
  tagAuto: "00000000-0000-4000-8000-000000000025",
  tagBrowser: "00000000-0000-4000-8000-000000000026",
} as const;
