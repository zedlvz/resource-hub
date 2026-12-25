import Link from "next/link";
import { ArrowRight } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { getAdminStats } from "@/lib/admin-service";

export const dynamic = "force-dynamic";

const CARDS = [
  { key: "pendingResources", label: "待审资源", href: "/admin/resources?status=pending" },
  { key: "approvedResources", label: "已通过资源", href: "/admin/resources?status=approved" },
  { key: "pendingReports", label: "待处理举报", href: "/admin/reports?status=open" },
  { key: "users", label: "注册用户", href: "/admin/users" },
] as const;

export default async function AdminOverviewPage() {
  const stats = await getAdminStats();

  return (
    <section className="space-y-5">
      <h2 className="text-lg font-semibold text-ink">概览统计</h2>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {CARDS.map((card) => (
          <Link
            key={card.key}
            href={card.href}
            className="group rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-canvas"
          >
            <Card className="h-full p-4 transition-colors duration-120 group-hover:border-line-strong">
              <div className="flex items-center justify-between gap-2">
                <p className="text-13 text-ink-secondary">{card.label}</p>
                <ArrowRight
                  aria-hidden="true"
                  className="size-4 text-ink-muted transition-colors duration-120 group-hover:text-primary"
                />
              </div>
              <p className="meta mt-2 text-3xl font-semibold leading-tight text-ink">
                {stats[card.key]}
              </p>
            </Card>
          </Link>
        ))}
      </div>
      <Card className="p-4">
        <p className="text-13 text-ink-secondary">
          所有审核、用户与举报处理动作均写入操作日志，可在「操作日志」中追溯。
        </p>
        <Button asChild variant="outline" size="sm" className="mt-3 h-10 px-3 sm:h-8">
          <Link href="/admin/logs">
            查看操作日志
            <ArrowRight aria-hidden="true" />
          </Link>
        </Button>
      </Card>
    </section>
  );
}
