import { redirect } from "next/navigation";

import { Card } from "@/components/ui/card";
import { requireUser } from "@/lib/api";
import { prisma } from "@/lib/db";

export default async function MeOverviewPage() {
  const user = await requireUser();
  if (!user) redirect("/login?next=%2Fme");

  const [submissions, favorites, ratings, reports] = await Promise.all([
    prisma.resource.count({ where: { submitterId: user.id } }),
    prisma.favorite.count({ where: { userId: user.id } }),
    prisma.rating.count({ where: { userId: user.id } }),
    prisma.report.count({ where: { userId: user.id } }),
  ]);

  // 统计卡片仅展示数据，跳转统一由上方 MeNav 单一入口承担，避免同页重复入口
  const stats = [
    { label: "我的提交", count: submissions },
    { label: "我的收藏", count: favorites },
    { label: "我的评分", count: ratings },
    { label: "我的举报", count: reports },
  ];

  return (
    <section className="space-y-4">
      <Card className="p-4 sm:p-5">
        <dl className="grid gap-3 text-13 sm:grid-cols-3">
          <div>
            <dt className="text-ink-muted">登录邮箱</dt>
            <dd className="mt-1 break-all font-medium text-ink">{user.email}</dd>
          </div>
          <div>
            <dt className="text-ink-muted">账号角色</dt>
            <dd className="mt-1 font-medium text-ink">
              {user.role === "admin" ? "管理员" : "普通用户"}
            </dd>
          </div>
          <div>
            <dt className="text-ink-muted">邮箱验证</dt>
            <dd className="mt-1 font-medium text-ink">
              {user.emailVerified ? "已验证" : "未验证"}
            </dd>
          </div>
        </dl>
      </Card>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((item) => (
          <Card key={item.label} className="h-full p-4 sm:p-5">
            <p className="text-13 text-ink-secondary">{item.label}</p>
            <p className="meta mt-3 text-3xl font-semibold leading-tight text-ink">{item.count}</p>
          </Card>
        ))}
      </div>
    </section>
  );
}
