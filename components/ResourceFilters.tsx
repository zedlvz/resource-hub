"use client";

import { useEffect, useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { buildListHref, saveListFocusRestore, type FilterValues } from "@/lib/list-url";
import { RESOURCE_TYPE_LABELS } from "@/lib/labels";
import { cn } from "@/lib/utils";
import { PLATFORMS, RESOURCE_TYPES } from "@/lib/validation";

export type { FilterValues } from "@/lib/list-url";

type Props = {
  values: FilterValues;
  licenses: string[];
  isPending: boolean;
  onNavigate: (href: string) => void;
  onApplied?: () => void;
  idPrefix: string;
  layout?: "inline" | "drawer";
};

const ALL = "all";

function Field({
  id,
  label,
  className,
  isDrawer = false,
  children,
}: {
  id?: string;
  label: string;
  className?: string;
  isDrawer?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div className={cn("flex min-w-0 flex-col gap-1.5", className)}>
      <Label
        htmlFor={id}
        className={cn(
          "h-5 whitespace-nowrap text-12 font-medium leading-5",
          isDrawer ? "text-white/70" : "text-ink-secondary",
        )}
      >
        {label}
      </Label>
      {children}
    </div>
  );
}

/**
 * 列表属性筛选（关键词 / 类型 / 平台 / 授权），受控同步 URL values 但不重挂载表单，保护输入焦点与中文输入法。
 * drawer 布局为纯单列一行一项，适配 380px 左侧玻璃抽屉与手机底部抽屉。
 */
export function ResourceFilters({
  values,
  licenses,
  isPending,
  onNavigate,
  onApplied,
  idPrefix,
  layout = "inline",
}: Props) {
  const [form, setForm] = useState({
    keyword: values.keyword,
    type: values.type,
    platform: values.platform,
    license: values.license,
  });

  useEffect(() => {
    setForm({
      keyword: values.keyword,
      type: values.type,
      platform: values.platform,
      license: values.license,
    });
  }, [values.keyword, values.type, values.platform, values.license]);

  const composingRef = useRef(false);
  const isDrawer = layout === "drawer";
  const keywordId = `${idPrefix}-filter-keyword`;
  const typeId = `${idPrefix}-filter-type`;
  const platformId = `${idPrefix}-filter-platform`;
  const licenseId = `${idPrefix}-filter-license`;

  const inputCls = isDrawer
    ? "h-11 w-full min-w-0 rounded-lg border-white/15 bg-white/[0.05] px-3.5 text-sm text-white placeholder:text-white/35 focus-visible:border-cyan-200/50 focus-visible:ring-cyan-200/20"
    : "h-10 rounded-md";
  const triggerCls = isDrawer
    ? "h-11 w-full min-w-0 overflow-hidden whitespace-nowrap rounded-lg border-white/15 bg-white/[0.05] px-3.5 text-sm text-white hover:bg-white/[0.08] focus-visible:border-cyan-200/50 focus-visible:ring-cyan-200/20 data-placeholder:text-white/45 [&_span]:truncate [&_svg]:text-white/50"
    : "h-10 w-full min-w-0 whitespace-nowrap rounded-md";

  function pushForm(next: typeof form) {
    onNavigate(
      buildListHref({
        ...values,
        keyword: next.keyword.trim(),
        type: next.type,
        platform: next.platform,
        license: next.license,
      }),
    );
    onApplied?.();
  }

  function selectField(key: "type" | "platform" | "license", value: string) {
    const next = { ...form, [key]: value === ALL ? "" : value };
    setForm(next);
    const focusId = key === "type" ? typeId : key === "platform" ? platformId : licenseId;
    if (!isDrawer) saveListFocusRestore(focusId);
    onNavigate(buildListHref({ ...values, ...next }));
  }

  return (
    <form
      aria-busy={isPending || undefined}
      onSubmit={(event) => {
        if (composingRef.current) {
          event.preventDefault();
          return;
        }
        event.preventDefault();
        if (!isDrawer) saveListFocusRestore(keywordId);
        pushForm(form);
      }}
      onReset={(event) => {
        event.preventDefault();
        const cleared = { keyword: "", type: "", platform: "", license: "" };
        setForm(cleared);
        if (!isDrawer) saveListFocusRestore(keywordId);
        onNavigate(buildListHref({ ...values, ...cleared }));
        onApplied?.();
      }}
      className={cn(
        "rounded-lg border border-line bg-surface",
        isDrawer ? "border-0 bg-transparent p-0" : "p-3.5 sm:p-4",
      )}
    >
      <div className={cn(isDrawer ? "space-y-4" : "flex flex-wrap items-end gap-3")}>
        <div
          className={cn(
            "grid flex-1 gap-3.5",
            isDrawer ? "grid-cols-1" : "grid-cols-2 lg:grid-cols-4",
          )}
        >
          <Field
            id={keywordId}
            label="关键词"
            isDrawer={isDrawer}
            className={cn(!isDrawer && "col-span-2 lg:col-span-1")}
          >
            <Input
              id={keywordId}
              type="search"
              value={form.keyword}
              onChange={(event) => setForm((prev) => ({ ...prev, keyword: event.target.value }))}
              onCompositionStart={() => {
                composingRef.current = true;
              }}
              onCompositionEnd={() => {
                composingRef.current = false;
              }}
              placeholder={isDrawer ? "搜软件名、工具或用途…" : "名称、简介或描述"}
              autoComplete="off"
              className={inputCls}
            />
          </Field>

          <Field id={typeId} label="类型" isDrawer={isDrawer}>
            <Select value={form.type || ALL} onValueChange={(value) => selectField("type", value)}>
              <SelectTrigger id={typeId} className={triggerCls} aria-label="类型筛选">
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

          <Field id={platformId} label="平台" isDrawer={isDrawer}>
            <Select
              value={form.platform || ALL}
              onValueChange={(value) => selectField("platform", value)}
            >
              <SelectTrigger id={platformId} className={triggerCls} aria-label="平台筛选">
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

          <Field id={licenseId} label="授权" isDrawer={isDrawer}>
            <Select
              value={form.license || ALL}
              onValueChange={(value) => selectField("license", value)}
            >
              <SelectTrigger id={licenseId} className={triggerCls} aria-label="授权筛选">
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
        </div>

        <div className={cn("flex items-center gap-2.5", isDrawer ? "pt-3" : "shrink-0")}>
          {isDrawer ? (
            <>
              <button
                type="submit"
                disabled={isPending}
                className="micro-press inline-flex h-11 items-center justify-center rounded-full border border-cyan-200/30 bg-cyan-300/[0.14] px-6 text-[13px] font-medium text-cyan-50 hover:bg-cyan-300/[0.22] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-200/60 disabled:opacity-50"
              >
                {isPending ? "应用中…" : "应用筛选"}
              </button>
              <button
                type="reset"
                disabled={isPending}
                className="micro-press inline-flex h-11 items-center justify-center rounded-full border border-white/15 bg-white/[0.05] px-5 text-[13px] text-white/80 hover:bg-white/[0.11] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40 disabled:opacity-50"
              >
                重置
              </button>
            </>
          ) : (
            <>
              <Button type="submit" loading={isPending} className="h-10 rounded-md px-5">
                筛选
              </Button>
              <Button
                type="reset"
                variant="outline"
                disabled={isPending}
                className="h-10 rounded-md px-4"
              >
                重置
              </Button>
            </>
          )}
        </div>
      </div>
    </form>
  );
}
