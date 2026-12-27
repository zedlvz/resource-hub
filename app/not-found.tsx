import Link from "next/link";

import { Button } from "@/components/ui/button";

export default function RootNotFound() {
  return (
    <div className="mx-auto w-full max-w-xl py-10">
      <div className="space-y-4 rounded-lg border border-white/10 bg-surface p-8 text-center text-ink">
        <p className="lab-font-mono text-[10px] tracking-[0.24em] text-white/45">
          404 — NOT AVAILABLE
        </p>
        <h1 className="text-2xl font-semibold tracking-tight text-white">资源不存在或未公开展示</h1>
        <p className="text-13 leading-relaxed text-ink-secondary">
          该页面或资源可能不存在、尚未通过审核，或已被下架、删除。未公开资源仅提交本人与管理员可见。
        </p>
        <div className="pt-2">
          <Button asChild className="rounded-md">
            <Link href="/resources" prefetch={false}>
              返回资源列表
            </Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
