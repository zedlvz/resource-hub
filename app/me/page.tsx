import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowRight } from "lucide-react";

import { Card } from "@/components/ui/card";
import { requireUser } from "@/lib/api";
import { prisma } from "@/lib/db";

export default async function MeOverviewPage() {
  const user = await requireUser();
  if (!user) redirect("/login");

  const [submissions, favorites, ratings, reports] = await Promise.all([
    prisma.resource.count({ where: { submitterId: user.id } }),
    prisma.favorite.count({ where: { userId: user.id } }),
    prisma.rating.count({ where: { userId: user.id } }),
    prisma.report.count({ where: { userId: user.id } }),
  ]);

  const items = [
    { href: "/me/submissions", label: "我的提交", count: submissions },
    { href: "/me/favorites", label: "我的收藏", count: favorites },
    { href: "/me/ratings", label: "我的评分", count: ratings },
    { href: "/me/reports", label: "我的举报", count: reports },
  ];

  return (
    <section className="space-y-4">
      <Card className="p-4">
        <p className="text-13 text-ink-secondary">
          邮箱：{user.email} · 角色：{user.role} · 邮箱已验证：{user.emailVerified ? "是" : "否"}
        </p>
      </Card>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {items.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className="group rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-canvas"
          >
            <Card className="h-full p-4 transition-colors duration-120 group-hover:border-line-strong">
              <div className="flex items-center justify-between gap-2">
                <span className="text-13 text-ink-secondary">{item.label}</span>
                <ArrowRight
                  aria-hidden="true"
                  className="size-4 text-ink-muted transition-colors duration-120 group-hover:text-primary"
                />
              </div>
              <p className="meta mt-2 text-3xl font-semibold leading-tight text-ink">
                {item.count}
              </p>
            </Card>
          </Link>
        ))}
      </div>
    </section>
  );
}
