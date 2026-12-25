import { Skeleton } from "@/components/ui/skeleton";

export default function ResourcesLoading() {
  return (
    <div className="space-y-4" role="status" aria-label="资源列表加载中">
      <div className="flex flex-col gap-1.5">
        <Skeleton className="h-7 w-28" />
        <Skeleton className="h-4 w-80 max-w-full" />
      </div>

      <div className="rounded-md border border-line bg-subtle p-3">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <Skeleton className="col-span-2 h-9 sm:col-span-1" />
          <Skeleton className="h-9" />
          <Skeleton className="h-9" />
          <Skeleton className="h-9" />
          <Skeleton className="h-9" />
          <Skeleton className="h-9" />
        </div>
        <div className="mt-3 flex gap-2 md:hidden">
          <Skeleton className="h-10 flex-1" />
          <Skeleton className="h-10 flex-1" />
        </div>
      </div>

      <Skeleton className="h-4 w-28" />

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }).map((_, index) => (
          <Skeleton key={index} className="h-[175px] rounded-md" />
        ))}
      </div>
      <span className="sr-only">加载中...</span>
    </div>
  );
}
