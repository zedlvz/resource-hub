import { Skeleton } from "@/components/ui/skeleton";

export default function AdminLoading() {
  return (
    <div className="space-y-5" role="status" aria-label="后台加载中">
      <div className="space-y-1.5">
        <Skeleton className="h-7 w-32" />
        <Skeleton className="h-4 w-72 max-w-full" />
      </div>

      <div className="flex flex-col gap-3 rounded-md border border-line bg-subtle p-3 md:flex-row md:flex-wrap md:items-end">
        <div className="flex flex-1 flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end">
          <Skeleton className="h-10 w-full sm:h-9 sm:w-32" />
          <Skeleton className="h-10 w-full sm:h-9 sm:w-40" />
          <Skeleton className="h-10 w-full sm:h-9 sm:w-40" />
          <Skeleton className="h-10 w-full sm:h-9 sm:w-40" />
          <Skeleton className="h-10 w-full sm:h-9 sm:min-w-[180px] sm:flex-1" />
        </div>
        <div className="flex w-full items-center gap-2 md:w-auto">
          <Skeleton className="h-10 flex-1 md:w-20 md:flex-none" />
          <Skeleton className="h-10 flex-1 md:w-20 md:flex-none" />
        </div>
      </div>

      <div className="overflow-hidden rounded-md border border-line bg-surface">
        <div className="flex h-11 items-center gap-3 border-b border-line bg-subtle px-3">
          <Skeleton className="h-3 w-10" />
          <Skeleton className="h-3 w-12" />
          <Skeleton className="h-3 w-20" />
          <Skeleton className="h-3 w-10" />
          <Skeleton className="ml-auto h-3 w-12" />
        </div>
        {Array.from({ length: 6 }).map((_, index) => (
          <div
            key={index}
            className="flex items-center gap-3 border-b border-line px-3 py-3 last:border-0"
          >
            <Skeleton className="size-5 shrink-0" />
            <Skeleton className="h-4 w-1/3" />
            <Skeleton className="h-4 w-1/5" />
            <Skeleton className="h-5 w-16" />
            <Skeleton className="ml-auto h-8 w-24" />
          </div>
        ))}
      </div>
      <span className="sr-only">加载中...</span>
    </div>
  );
}
