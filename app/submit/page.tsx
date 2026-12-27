import { redirect } from "next/navigation";

import { SubmitForm } from "@/components/SubmitForm";
import { requireUser } from "@/lib/api";
import { displayCategoryName } from "@/lib/category-display";
import { prisma } from "@/lib/db";
import { loginHrefWithNext, searchParamsToQuery } from "@/lib/safe-next";

export default async function SubmitPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  const user = await requireUser();
  if (!user) redirect(loginHrefWithNext(`/submit${searchParamsToQuery(sp)}`));

  const [categories, tags] = await Promise.all([
    prisma.category.findMany({
      where: { slug: { not: "scripts" } },
      orderBy: { sort: "asc" },
      select: { id: true, name: true, slug: true },
    }),
    prisma.tag.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true } }),
  ]);

  return (
    <div className="mx-auto w-full max-w-2xl space-y-6">
      <div className="space-y-1">
        <h1 className="display text-xl text-ink">提交资源</h1>
        <p className="text-13 text-ink-secondary">
          拖入本地文件或粘贴链接即可自动识别类别与信息（英文公开简介自动译为中文），本地文件不上传服务器；本站仅收录公网外链，提交后进入待审核队列。
        </p>
      </div>
      <SubmitForm
        categories={categories.map((c) => ({
          ...c,
          name: displayCategoryName(c.slug, c.name),
        }))}
        tags={tags}
      />
    </div>
  );
}
