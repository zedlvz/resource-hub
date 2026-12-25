"use client";

import { Search } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

/** 首页 Hero 搜索：直边清晰输入栏 + 标准按钮 + 路由跳转到资源列表。 */
export function HeroSearch({ className }: { className?: string }) {
  const router = useRouter();
  const [keyword, setKeyword] = useState("");
  const [pending, startTransition] = useTransition();

  function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const params = new URLSearchParams();
    const trimmed = keyword.trim();
    if (trimmed) params.set("keyword", trimmed);
    startTransition(() => {
      router.push(params.size ? `/resources?${params.toString()}` : "/resources");
    });
  }

  return (
    <form
      role="search"
      onSubmit={onSubmit}
      className={cn("flex w-full items-center gap-2.5", className)}
    >
      <div className="relative min-w-0 flex-1">
        <Search
          aria-hidden="true"
          className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-dusk-muted"
        />
        <Input
          type="search"
          name="keyword"
          value={keyword}
          onChange={(event) => setKeyword(event.target.value)}
          placeholder="搜索软件、插件或 AI 工具"
          aria-label="搜索资源"
          className="h-12 rounded-lg border-dusk-line-strong bg-dusk-surface pl-10 text-14 text-dusk-ink placeholder:text-dusk-muted focus-visible:border-dusk-accent"
        />
      </div>
      <Button type="submit" size="lg" loading={pending} className="h-12 shrink-0 px-6">
        {pending ? "搜索中..." : "搜索"}
      </Button>
    </form>
  );
}
