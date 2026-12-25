"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { FilterBar } from "@/components/ui/filter-bar";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { RESOURCE_TYPE_LABELS, SORT_OPTIONS } from "@/lib/labels";
import { cn } from "@/lib/utils";
import { PLATFORMS, RESOURCE_TYPES } from "@/lib/validation";

export type FilterValues = {
  keyword: string;
  category: string;
  type: string;
  platform: string;
  license: string;
  sort: string;
};

type Props = {
  values: FilterValues;
  categories: { slug: string; name: string }[];
  licenses: string[];
  hideSort?: boolean;
  actionWrapper?: (node: React.ReactNode) => React.ReactNode;
};

const ALL = "all";

const EMPTY_FILTERS: FilterValues = {
  keyword: "",
  category: "",
  type: "",
  platform: "",
  license: "",
  sort: "latest",
};

function Field({
  id,
  label,
  className,
  children,
}: {
  id?: string;
  label: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div className={cn("flex min-w-0 flex-col gap-1", className)}>
      <Label htmlFor={id} className="text-12 font-medium text-ink-secondary">
        {label}
      </Label>
      {children}
    </div>
  );
}

export function ResourceFilters({
  values,
  categories,
  licenses,
  hideSort = false,
  actionWrapper,
}: Props) {
  const router = useRouter();
  const [form, setForm] = useState<FilterValues>(values);
  const [pending, startTransition] = useTransition();

  function apply(next: FilterValues) {
    const params = new URLSearchParams();
    if (next.keyword.trim()) params.set("keyword", next.keyword.trim());
    if (next.category) params.set("category", next.category);
    if (next.type) params.set("type", next.type);
    if (next.platform) params.set("platform", next.platform);
    if (next.license) params.set("license", next.license);
    if (next.sort && next.sort !== "latest") params.set("sort", next.sort);
    startTransition(() => {
      router.push(params.size ? `/resources?${params.toString()}` : "/resources");
    });
  }

  function setField<K extends keyof FilterValues>(key: K, value: FilterValues[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  function selectField(key: keyof FilterValues, value: string) {
    const next = value === ALL ? "" : value;
    apply({ ...form, [key]: next });
  }

  return (
    <FilterBar
      pending={pending}
      submitLabel="筛选"
      resetLabel="重置"
      actionWrapper={actionWrapper}
      onSubmit={(event) => {
        event.preventDefault();
        apply(form);
      }}
      onReset={() => {
        setForm(EMPTY_FILTERS);
        apply(EMPTY_FILTERS);
      }}
    >
      <div className="grid w-full grid-cols-2 gap-3 sm:flex-1 sm:grid-cols-3">
        <Field id="filter-keyword" label="关键词" className="col-span-2 sm:col-span-1">
          <Input
            id="filter-keyword"
            type="search"
            value={form.keyword}
            onChange={(event) => setField("keyword", event.target.value)}
            placeholder="名称、简介或描述"
            className="h-10 sm:h-9"
          />
        </Field>

        <Field id="filter-category" label="分类">
          <Select
            value={form.category || ALL}
            onValueChange={(value) => selectField("category", value)}
          >
            <SelectTrigger id="filter-category" className="h-10 sm:h-9" aria-label="分类筛选">
              <SelectValue placeholder="全部分类" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>全部分类</SelectItem>
              {categories.map((item) => (
                <SelectItem key={item.slug} value={item.slug}>
                  {item.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>

        <Field id="filter-type" label="类型">
          <Select value={form.type || ALL} onValueChange={(value) => selectField("type", value)}>
            <SelectTrigger id="filter-type" className="h-10 sm:h-9" aria-label="类型筛选">
              <SelectValue placeholder="全部类型" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>全部类型</SelectItem>
              {RESOURCE_TYPES.map((item) => (
                <SelectItem key={item} value={item}>
                  {RESOURCE_TYPE_LABELS[item] ?? item}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>

        <Field id="filter-platform" label="平台">
          <Select
            value={form.platform || ALL}
            onValueChange={(value) => selectField("platform", value)}
          >
            <SelectTrigger id="filter-platform" className="h-10 sm:h-9" aria-label="平台筛选">
              <SelectValue placeholder="全部平台" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>全部平台</SelectItem>
              {PLATFORMS.map((item) => (
                <SelectItem key={item} value={item}>
                  {item}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>

        <Field id="filter-license" label="授权">
          <Select
            value={form.license || ALL}
            onValueChange={(value) => selectField("license", value)}
          >
            <SelectTrigger id="filter-license" className="h-10 sm:h-9" aria-label="授权筛选">
              <SelectValue placeholder="全部授权" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>全部授权</SelectItem>
              {licenses.map((item) => (
                <SelectItem key={item} value={item}>
                  {item}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>

        {!hideSort ? (
          <Field id="filter-sort" label="排序">
            <Select value={form.sort} onValueChange={(value) => selectField("sort", value)}>
              <SelectTrigger id="filter-sort" className="h-10 sm:h-9" aria-label="排序方式">
                <SelectValue placeholder="排序方式" />
              </SelectTrigger>
              <SelectContent>
                {SORT_OPTIONS.map((item) => (
                  <SelectItem key={item.value} value={item.value}>
                    {item.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
        ) : null}
      </div>
    </FilterBar>
  );
}
