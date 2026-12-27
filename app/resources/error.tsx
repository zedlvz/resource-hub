"use client";

import Link from "next/link";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";

export default function ResourcesError({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="mx-auto max-w-xl space-y-4 rounded-lg border border-white/10 bg-surface p-6">
      <Alert variant="error" className="rounded-md">
        <AlertTitle>加载资源列表失败</AlertTitle>
        <AlertDescription>网络异常或服务暂时不可用，请重试。</AlertDescription>
      </Alert>
      <div className="flex flex-wrap items-center gap-2">
        <Button onClick={reset} className="rounded-md">
          重试
        </Button>
        <Button asChild variant="outline" className="rounded-md">
          <Link href="/">返回首页</Link>
        </Button>
      </div>
    </div>
  );
}
