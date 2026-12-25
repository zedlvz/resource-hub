"use client";

import { Search } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import CurvedInput from "@/components/effects/CurvedInput/CurvedInput";

/** 首页 Hero 搜索：CurvedInput 弧形输入栏 + 路由跳转到资源列表。 */
export function HeroSearch({ className }: { className?: string }) {
  const router = useRouter();
  const [keyword, setKeyword] = useState("");
  const [pending, startTransition] = useTransition();

  function submit(value: string) {
    const params = new URLSearchParams();
    const trimmed = value.trim();
    if (trimmed) params.set("keyword", trimmed);
    startTransition(() => {
      router.push(params.size ? `/resources?${params.toString()}` : "/resources");
    });
  }

  return (
    <CurvedInput
      className={className}
      width="100%"
      value={keyword}
      onChange={setKeyword}
      onSubmit={submit}
      type="search"
      name="keyword"
      ariaLabel="搜索资源"
      placeholder="搜索软件、插件或 AI 工具"
      buttonText={pending ? "搜索中..." : "搜索"}
      bend={16}
      height={48}
      cornerRadius={8}
      borderWidth={1}
      fontSize={14}
      shadowSize="none"
      backgroundColor="var(--dusk-surface)"
      textColor="var(--dusk-ink)"
      placeholderColor="var(--dusk-ink-muted)"
      borderColor="var(--dusk-line-strong)"
      buttonColor="var(--dusk-accent-strong)"
      buttonTextColor="var(--surface)"
      iconColor="var(--dusk-accent)"
      icon={<Search x={-6} y={-6} size={12} strokeWidth={2.4} color="var(--surface)" />}
    />
  );
}
