import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

export default function ResourceDetailLoading() {
  return (
    <div className="mx-auto w-full max-w-4xl space-y-6" role="status" aria-label="资源详情加载中">
      <div className="flex items-center justify-between">
        <Skeleton className="h-10 w-28 sm:h-8" />
        <Skeleton className="h-10 w-16 sm:h-8" />
      </div>

      <Card className="p-4 sm:p-6">
        <div className="flex items-start gap-4">
          <Skeleton className="size-14 shrink-0" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-8 w-2/3 max-w-xs" />
            <Skeleton className="h-4 w-full max-w-md" />
            <div className="flex flex-wrap gap-1.5">
              <Skeleton className="h-6 w-16" />
              <Skeleton className="h-6 w-14" />
              <Skeleton className="h-6 w-14" />
            </div>
          </div>
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          <Skeleton className="h-10 w-20" />
          <Skeleton className="h-10 w-24" />
          <Skeleton className="h-10 w-20" />
        </div>
        <Skeleton className="mt-4 h-11 w-full" />
      </Card>

      <Card className="space-y-3 p-4 sm:p-6">
        <Skeleton className="h-6 w-24" />
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-11/12" />
        <Skeleton className="h-4 w-3/4" />
      </Card>

      <Card className="grid gap-4 p-4 sm:grid-cols-2 sm:p-6">
        {Array.from({ length: 6 }).map((_, index) => (
          <div key={index} className="space-y-1.5">
            <Skeleton className="h-3 w-16" />
            <Skeleton className="h-4 w-24" />
          </div>
        ))}
      </Card>

      <span className="sr-only">加载中...</span>
    </div>
  );
}
