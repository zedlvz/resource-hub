import Link from "next/link";

import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";

export default function ForbiddenPage() {
  return (
    <main className="mx-auto flex min-h-screen w-full max-w-xl flex-col justify-center px-4 py-16">
      <EmptyState
        kind="permission"
        title="403 · 权限不足"
        description="当前账号无权访问审核后台，仅管理员可进入。"
        action={
          <div className="flex flex-wrap items-center justify-center gap-2">
            <Button asChild>
              <Link href="/">返回首页</Link>
            </Button>
            <Button asChild variant="outline">
              <Link href="/me">用户中心</Link>
            </Button>
          </div>
        }
      />
    </main>
  );
}
