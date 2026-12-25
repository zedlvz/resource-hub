import Link from "next/link";
import { XIcon } from "lucide-react";

import { Pagination } from "@/components/Pagination";
import { ResourceCard } from "@/components/ResourceCard";
import type { FilterValues } from "@/components/ResourceFilters";
import { CountUp } from "@/components/effects/CountUp/CountUp";
import FadeContent from "@/components/effects/FadeContent/FadeContent";
import { ClickSparkWrap, GlareWrap, StarCtaLink } from "@/components/effects/MotionPrimitives";
import { PageNoise } from "@/components/effects/PageNoise";
import { ResourceFiltersMotion } from "@/components/resources/ResourceFiltersMotion";
import { ResourcesSortTabs } from "@/components/resources/ResourcesSortTabs";
import { ResourcesBackground } from "@/components/resources/ResourcesBackground";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Tag } from "@/components/ui/tag";
import { prisma } from "@/lib/db";
import { RESOURCE_TYPE_LABELS, SORT_OPTIONS } from "@/lib/labels";
import { listResources } from "@/lib/resource-service";

export const dynamic = "force-dynamic";

const PAGE_SIZE = 20;
const SORTS = ["latest", "hot", "rating"] as const;

type SearchParams = Record<string, string | string[] | undefined>;

function single(params: SearchParams, key: string): string {
  const value = params[key];
  return typeof value === "string" ? value : "";
}

function buildListHref(values: FilterValues): string {
  const params = new URLSearchParams();
  if (values.keyword.trim()) params.set("keyword", values.keyword.trim());
  if (values.category) params.set("category", values.category);
  if (values.type) params.set("type", values.type);
  if (values.platform) params.set("platform", values.platform);
  if (values.license) params.set("license", values.license);
  if (values.sort && values.sort !== "latest") params.set("sort", values.sort);
  return params.size ? `/resources?${params.toString()}` : "/resources";
}

export default async function ResourcesPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const params = await searchParams;
  const sort = SORTS.includes(single(params, "sort") as (typeof SORTS)[number])
    ? single(params, "sort")
    : "latest";
  const values: FilterValues = {
    keyword: single(params, "keyword"),
    category: single(params, "category"),
    type: single(params, "type"),
    platform: single(params, "platform"),
    license: single(params, "license"),
    sort,
  };
  const page = Math.max(1, Number.parseInt(single(params, "page"), 10) || 1);

  const [result, categories, licenseRows] = await Promise.all([
    listResources({ ...values, page, pageSize: PAGE_SIZE }),
    prisma.category.findMany({ orderBy: { sort: "asc" }, select: { name: true, slug: true } }),
    prisma.resource.findMany({
      where: { status: "approved", licenseType: { not: null } },
      distinct: ["licenseType"],
      select: { licenseType: true },
    }),
  ]);
  const licenses = licenseRows
    .map((row) => row.licenseType)
    .filter((value): value is string => value !== null)
    .sort();

  const activeFilters: { key: keyof FilterValues; label: string; display: string }[] = [];
  if (values.keyword) {
    activeFilters.push({ key: "keyword", label: "关键词", display: values.keyword });
  }
  if (values.category) {
    const name = categories.find((item) => item.slug === values.category)?.name;
    activeFilters.push({ key: "category", label: "分类", display: name ?? values.category });
  }
  if (values.type) {
    activeFilters.push({
      key: "type",
      label: "类型",
      display: RESOURCE_TYPE_LABELS[values.type] ?? values.type,
    });
  }
  if (values.platform) {
    activeFilters.push({ key: "platform", label: "平台", display: values.platform });
  }
  if (values.license) {
    activeFilters.push({ key: "license", label: "授权", display: values.license });
  }
  const hasFilters = activeFilters.length > 0;
  const activeSortLabel = SORT_OPTIONS.find((item) => item.value === sort)?.label ?? "最新收录";

  return (
    <div className="space-y-5">
      <ResourcesBackground />
      <PageNoise />

      <header className="flex flex-wrap items-end justify-between gap-x-6 gap-y-4 border-b border-line pb-5">
        <div className="min-w-0 flex-1 basis-72">
          <p className="eyebrow">Resource Index</p>
          <h1 className="display mt-1.5 text-ink">资源列表</h1>
          <p className="mt-2 max-w-2xl text-13 leading-relaxed text-ink-secondary">
            按关键词、分类、类型、平台与授权筛选已收录资源，筛选条件会同步到地址栏。
          </p>
        </div>
        <dl className="flex shrink-0 items-center gap-5 rounded-lg border border-line bg-surface px-4 py-3">
          <div>
            <dt className="text-12 text-ink-muted">匹配结果</dt>
            <dd className="meta mt-1 text-2xl font-semibold leading-none text-ink">
              <CountUp key={result.total} to={result.total} />
            </dd>
          </div>
          <div aria-hidden="true" className="h-8 w-px bg-line" />
          <div>
            <dt className="text-12 text-ink-muted">当前排序</dt>
            <dd className="mt-1 text-13 font-medium text-ink">{activeSortLabel}</dd>
          </div>
        </dl>
      </header>

      <ResourcesSortTabs values={values} sort={sort} />
      <ResourceFiltersMotion
        key={JSON.stringify(values)}
        values={values}
        categories={categories}
        licenses={licenses}
      />

      <div className="flex flex-wrap items-center gap-2">
        <p className="meta text-13 text-ink-secondary">
          共 <span className="font-semibold text-ink">{result.total}</span> 个资源
        </p>
        {hasFilters ? (
          <>
            <span aria-hidden="true" className="h-4 w-px bg-line" />
            <div className="flex flex-wrap items-center gap-1.5">
              {activeFilters.map((item) => (
                <Tag
                  key={item.key}
                  asChild
                  interactive
                  variant="primary"
                  className="h-10 gap-1 pr-2 pl-2.5 text-13 sm:h-8"
                >
                  <Link
                    href={buildListHref({ ...values, [item.key]: "" })}
                    aria-label={`移除筛选：${item.label} ${item.display}`}
                  >
                    <span className="max-w-[220px] truncate">
                      {item.label}：{item.display}
                    </span>
                    <XIcon aria-hidden="true" />
                  </Link>
                </Tag>
              ))}
              <ClickSparkWrap>
                <Button
                  asChild
                  variant="ghost"
                  size="sm"
                  className="h-10 px-2 text-primary hover:text-primary-hover sm:h-8"
                >
                  <Link href="/resources">清除全部</Link>
                </Button>
              </ClickSparkWrap>
            </div>
          </>
        ) : null}
      </div>

      {result.items.length === 0 ? (
        <EmptyState
          kind={hasFilters ? "no-results" : "empty"}
          title={hasFilters ? "没有符合条件的资源" : "暂无已收录资源"}
          description={
            hasFilters
              ? "可以调整关键词或清空筛选条件后重试。"
              : "资源通过审核后会出现在这里，也可以先提交一个资源。"
          }
          action={
            <div className="flex flex-wrap items-center justify-center gap-3">
              {hasFilters ? (
                <ClickSparkWrap>
                  <Button asChild variant="outline">
                    <Link href="/resources">清除全部筛选</Link>
                  </Button>
                </ClickSparkWrap>
              ) : null}
              <StarCtaLink href="/submit">提交资源</StarCtaLink>
            </div>
          }
        />
      ) : (
        <>
          <FadeContent
            key={`${sort}-${JSON.stringify(values)}-${page}`}
            trigger="mount"
            effect="fade"
            blur={false}
            duration={0.24}
            stagger={0.03}
            initialOpacity={0}
            className="grid gap-4 md:grid-cols-2 lg:grid-cols-3"
          >
            {result.items.map((resource) => (
              <GlareWrap key={resource.id}>
                <ResourceCard resource={resource} />
              </GlareWrap>
            ))}
          </FadeContent>
          <Pagination
            pathname="/resources"
            params={{
              keyword: values.keyword,
              category: values.category,
              type: values.type,
              platform: values.platform,
              license: values.license,
              sort: values.sort === "latest" ? undefined : values.sort,
            }}
            page={result.page}
            pageSize={result.pageSize}
            total={result.total}
            motion
          />
        </>
      )}
    </div>
  );
}
