import { Skeleton } from "@/components/ui/skeleton";

/**
 * 列表内容区骨架：仅在首次直接进入 /resources 且服务端数据未就绪时，
 * 由 ResourcesBrowser 内稳定、不随 searchParams 换 key 的 <Suspense fallback> 展示。
 * SPA 查询切换由 useTransition 保持旧内容，不会展示此骨架。
 */
export function ListResultsSkeleton() {
  return (
    <div className="space-y-6" role="status" aria-label="资源列表加载中">
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-5 border-b border-white/10 pb-7">
        <div className="min-w-0 flex-1 basis-72">
          <Skeleton className="h-[15px] w-44" />
          <Skeleton className="mt-2 h-10 w-36" />
          <Skeleton className="mt-2 h-[21px] w-96 max-w-full" />
        </div>
        <Skeleton className="h-[84px] w-[232px] rounded-lg" />
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {Array.from({ length: 20 }).map((_, index) => (
          <Skeleton key={index} className="h-[176px] rounded-lg" />
        ))}
      </div>

      <div className="flex h-8 items-center justify-between gap-3">
        <Skeleton className="h-4 w-36" />
        <Skeleton className="h-8 w-64" />
      </div>
      <span className="sr-only">加载中...</span>
    </div>
  );
}
