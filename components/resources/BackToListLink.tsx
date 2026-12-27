"use client";

import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { LIST_RESTORE_KEY, readListReturnRecord } from "@/components/resources/ListReturnMemory";
import { ButtonPathLight } from "@/components/ui/ButtonPathLight";
import { cn } from "@/lib/utils";

/**
 * 详情页返回链接：SSR 首帧固定输出可访问的 <Link href="/resources">返回资源列表</Link>；
 * 客户端挂载后如有 30 分钟内的列表记录，升级为原完整筛选 URL 并显示「返回原筛选列表」。
 * 普通左键点击时写入一次性恢复滚动标记；浏览器前进/后退完全交给原生历史栈。
 */
export function BackToListLink({ className }: { className?: string }) {
  const [state, setState] = useState<{ href: string; custom: boolean }>({
    href: "/resources",
    custom: false,
  });
  const savedScrollRef = useRef(0);

  useEffect(() => {
    const record = readListReturnRecord();
    if (!record) return;
    savedScrollRef.current = record.scrollY;
    setState({ href: record.url, custom: true });
  }, []);

  return (
    <Link
      href={state.href}
      prefetch={false}
      data-back-to-list=""
      onClick={(event) => {
        if (
          event.defaultPrevented ||
          event.button !== 0 ||
          event.metaKey ||
          event.ctrlKey ||
          event.shiftKey ||
          event.altKey
        ) {
          return;
        }
        if (!state.custom) return;
        try {
          window.sessionStorage.setItem(
            LIST_RESTORE_KEY,
            JSON.stringify({
              url: state.href,
              scrollY: savedScrollRef.current,
              ts: Date.now(),
            }),
          );
        } catch {
          // 忽略存储异常，正常回列表
        }
      }}
      className={cn(
        "micro-press micro-press-sm relative inline-flex h-9 items-center overflow-hidden rounded-full px-3.5 text-13 font-medium text-ink-secondary transition-colors duration-200 hover:text-white",
        className,
      )}
    >
      <span data-button-light-text="" className="relative z-10 inline-flex items-center gap-1.5">
        <ArrowLeft aria-hidden="true" className="size-4" />
        <span>{state.custom ? "返回原筛选列表" : "返回资源列表"}</span>
      </span>
      <ButtonPathLight />
    </Link>
  );
}
