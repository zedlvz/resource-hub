import { PaginationBar } from "@/components/ui/pagination";
import { PaginationMotion } from "@/components/effects/MotionPrimitives";

type Props = {
  pathname: string;
  params: Record<string, string | undefined>;
  page: number;
  pageSize: number;
  total: number;
  motion?: boolean;
};

function buildHref(
  { pathname, params }: Pick<Props, "pathname" | "params">,
  target: number,
): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value) search.set(key, value);
  }
  search.set("page", String(target));
  return `${pathname}?${search.toString()}`;
}

export function Pagination({ pathname, params, page, pageSize, total, motion = false }: Props) {
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  if (totalPages <= 1) return null;

  const bar = (
    <PaginationBar
      page={page}
      pageSize={pageSize}
      total={total}
      hrefForPage={(target) => buildHref({ pathname, params }, target)}
    />
  );
  return motion ? <PaginationMotion>{bar}</PaginationMotion> : bar;
}
