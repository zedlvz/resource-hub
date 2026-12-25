"use client";

import { Button } from "@/components/ui/button";
import { Pagination, PaginationContent, PaginationItem } from "@/components/ui/pagination";

type Props = {
  page: number;
  totalPages: number;
  total: number;
  onPageChange: (page: number) => void;
};

/** Client-side pagination for /me lists that page via state instead of URL. */
export function MePagination({ page, totalPages, total, onPageChange }: Props) {
  if (totalPages <= 1) return null;

  return (
    <Pagination className="justify-between">
      <span className="meta text-13 text-ink-secondary">
        第 {page} / {totalPages} 页 · 共 {total} 条
      </span>
      <PaginationContent>
        <PaginationItem>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="h-10 px-3 sm:h-8"
            disabled={page <= 1}
            onClick={() => onPageChange(page - 1)}
          >
            上一页
          </Button>
        </PaginationItem>
        <PaginationItem>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="h-10 px-3 sm:h-8"
            disabled={page >= totalPages}
            onClick={() => onPageChange(page + 1)}
          >
            下一页
          </Button>
        </PaginationItem>
      </PaginationContent>
    </Pagination>
  );
}
