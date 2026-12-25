import { cn } from "@/lib/utils";

function Skeleton({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="skeleton"
      aria-hidden="true"
      className={cn("animate-skeleton-pulse rounded-sm bg-subtle", className)}
      {...props}
    />
  );
}

export { Skeleton };
