import * as React from "react";
import Link from "next/link";
import { ChevronLeftIcon, ChevronRightIcon, MoreHorizontalIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

function Pagination({ className, ...props }: React.ComponentProps<"nav">) {
  return (
    <nav
      role="navigation"
      aria-label="分页导航"
      data-slot="pagination"
      className={cn("flex w-full flex-wrap items-center justify-center gap-3", className)}
      {...props}
    />
  );
}

function PaginationContent({ className, ...props }: React.ComponentProps<"ul">) {
  return (
    <ul
      data-slot="pagination-content"
      className={cn("flex items-center gap-1", className)}
      {...props}
    />
  );
}

function PaginationItem({ ...props }: React.ComponentProps<"li">) {
  return <li data-slot="pagination-item" {...props} />;
}

type PaginationLinkProps = { isActive?: boolean } & React.ComponentProps<"a">;

function PaginationLink({ className, isActive, ...props }: PaginationLinkProps) {
  return (
    <Button
      asChild
      variant={isActive ? "outline" : "ghost"}
      size="sm"
      className={cn(
        "h-10 min-w-10 tabular-nums sm:h-8 sm:min-w-8",
        isActive && "border-primary font-semibold text-primary",
        className,
      )}
    >
      <Link
        aria-current={isActive ? "page" : undefined}
        data-slot="pagination-link"
        data-active={isActive || undefined}
        {...(props as React.ComponentProps<typeof Link>)}
      />
    </Button>
  );
}

function PaginationPrevious({
  className,
  text = "上一页",
  ...props
}: React.ComponentProps<typeof PaginationLink> & { text?: string }) {
  return (
    <PaginationLink aria-label="上一页" className={cn("gap-1 pl-2", className)} {...props}>
      <ChevronLeftIcon />
      <span className="hidden sm:inline">{text}</span>
    </PaginationLink>
  );
}

function PaginationNext({
  className,
  text = "下一页",
  ...props
}: React.ComponentProps<typeof PaginationLink> & { text?: string }) {
  return (
    <PaginationLink aria-label="下一页" className={cn("gap-1 pr-2", className)} {...props}>
      <span className="hidden sm:inline">{text}</span>
      <ChevronRightIcon />
    </PaginationLink>
  );
}

function PaginationEllipsis({ className, ...props }: React.ComponentProps<"span">) {
  return (
    <span
      aria-hidden
      data-slot="pagination-ellipsis"
      className={cn("flex size-10 items-center justify-center text-ink-muted sm:size-8", className)}
      {...props}
    >
      <MoreHorizontalIcon className="size-4" />
    </span>
  );
}

function DisabledPage({ children }: { children: React.ReactNode }) {
  return (
    <span
      aria-disabled="true"
      className="inline-flex h-10 min-w-10 items-center justify-center gap-1 rounded-sm px-2 text-13 text-ink-muted opacity-50 select-none sm:h-8 sm:min-w-8"
    >
      {children}
    </span>
  );
}

function pageNumbers(current: number, total: number): (number | "ellipsis")[] {
  const pages = new Set<number>([1, total, current - 1, current, current + 1]);
  const valid = [...pages].filter((p) => p >= 1 && p <= total).sort((a, b) => a - b);
  const result: (number | "ellipsis")[] = [];
  for (let i = 0; i < valid.length; i += 1) {
    if (i > 0 && valid[i] - valid[i - 1] > 1) result.push("ellipsis");
    result.push(valid[i]);
  }
  return result;
}

export interface PaginationBarProps {
  page: number;
  pageSize: number;
  total: number;
  hrefForPage: (page: number) => string;
  className?: string;
}

function PaginationBar({ page, pageSize, total, hrefForPage, className }: PaginationBarProps) {
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const current = Math.min(Math.max(1, page), totalPages);

  return (
    <Pagination className={cn("justify-between", className)}>
      <span className="meta text-13 text-ink-secondary">
        共 {total} 条 · 第 {current} / {totalPages} 页
      </span>
      <PaginationContent>
        {current > 1 ? (
          <PaginationItem>
            <PaginationPrevious href={hrefForPage(current - 1)} />
          </PaginationItem>
        ) : (
          <PaginationItem>
            <DisabledPage>
              <ChevronLeftIcon className="size-4" />
              <span className="hidden sm:inline">上一页</span>
            </DisabledPage>
          </PaginationItem>
        )}
        {pageNumbers(current, totalPages).map((item, index) =>
          item === "ellipsis" ? (
            <PaginationItem key={`ellipsis-${index}`}>
              <PaginationEllipsis />
            </PaginationItem>
          ) : (
            <PaginationItem key={item}>
              <PaginationLink href={hrefForPage(item)} isActive={item === current}>
                {item}
              </PaginationLink>
            </PaginationItem>
          ),
        )}
        {current < totalPages ? (
          <PaginationItem>
            <PaginationNext href={hrefForPage(current + 1)} />
          </PaginationItem>
        ) : (
          <PaginationItem>
            <DisabledPage>
              <span className="hidden sm:inline">下一页</span>
              <ChevronRightIcon className="size-4" />
            </DisabledPage>
          </PaginationItem>
        )}
      </PaginationContent>
    </Pagination>
  );
}

export {
  Pagination,
  PaginationBar,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
};
