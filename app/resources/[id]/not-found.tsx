import Link from "next/link";

import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";

export default function ResourceNotFound() {
  return (
    <div className="mx-auto w-full max-w-xl py-8">
      <EmptyState
        kind="empty"
        title="资源不存在或未公开展示"
        description="该资源可能尚未通过审核，或已被下架、删除。"
        action={
          <Button asChild>
            <Link href="/resources">返回资源列表</Link>
          </Button>
        }
      />
    </div>
  );
}
