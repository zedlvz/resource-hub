import { Skeleton } from "@/components/ui/skeleton";

export default function HomeLoading() {
  return (
    <div className="space-y-8" role="status" aria-label="首页加载中">
      <section className="border-b border-line pb-6">
        <Skeleton className="h-8 w-3/4 max-w-md" />
        <Skeleton className="mt-3 h-4 w-full max-w-xl" />
        <div className="mt-5 flex flex-col gap-2 sm:flex-row">
          <Skeleton className="h-10 w-full sm:max-w-xl" />
          <Skeleton className="h-10 w-full sm:w-28" />
        </div>
      </section>

      <div>
        <div className="mb-3 flex items-center justify-between">
          <Skeleton className="h-6 w-20" />
          <Skeleton className="h-5 w-20" />
        </div>
        <div className="flex flex-wrap gap-2">
          {Array.from({ length: 8 }).map((_, index) => (
            <Skeleton key={index} className="h-10 w-20 sm:h-8" />
          ))}
        </div>
      </div>

      {[0, 1, 2].map((section) => (
        <div key={section}>
          <div className="mb-3 flex items-center justify-between">
            <div className="space-y-1.5">
              <Skeleton className="h-6 w-24" />
              <Skeleton className="h-4 w-36" />
            </div>
            <Skeleton className="h-5 w-20" />
          </div>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {[0, 1, 2].map((card) => (
              <Skeleton key={card} className="h-[175px] rounded-md" />
            ))}
          </div>
        </div>
      ))}
      <span className="sr-only">加载中...</span>
    </div>
  );
}
