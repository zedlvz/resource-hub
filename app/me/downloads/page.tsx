import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { DownloadsCenterClient } from "@/components/downloads/DownloadsCenterClient";
import { requireUser } from "@/lib/api";
import {
  ASSISTANT_PACKAGE_SHA256,
  ASSISTANT_PACKAGE_SIZE_LABEL,
} from "@/lib/downloads/assistant-release";

export const metadata: Metadata = {
  title: "我的下载 · 资源收录站",
};

export const dynamic = "force-dynamic";

export default async function MeDownloadsPage() {
  const user = await requireUser();
  if (!user) redirect("/login");

  return (
    <DownloadsCenterClient
      assistantSha256={ASSISTANT_PACKAGE_SHA256}
      assistantSizeLabel={ASSISTANT_PACKAGE_SIZE_LABEL}
      assistantRepoUrl={
        process.env.NEXT_PUBLIC_ASSISTANT_REPO_URL?.trim() ||
        process.env.ASSISTANT_REPO_URL?.trim() ||
        ""
      }
    />
  );
}
