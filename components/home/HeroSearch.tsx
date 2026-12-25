"use client";

import { Search } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

type HeroSearchProps = {
  className?: string;
  variant?: "default" | "lab";
};

/** 首页 Hero 搜索：直边清晰输入栏 + 标准按钮 + 路由跳转到资源列表。 */
export function HeroSearch({ className, variant = "default" }: HeroSearchProps) {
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

  if (variant === "lab") {
    return (
      <form
        role="search"
        onSubmit={onSubmit}
        className={cn(
          "flex w-full items-center gap-2 rounded-full border border-white/25 bg-[#0d1114]/85 p-1.5 pl-4 shadow-[0_0_40px_rgba(40,80,200,0.18)] backdrop-blur-md transition-colors focus-within:border-white/70",
          className,
        )}
      >
        <Search aria-hidden="true" className="size-4 shrink-0 text-white/60" />
        <input
          type="search"
          name="keyword"
          value={keyword}
          onChange={(event) => setKeyword(event.target.value)}
          placeholder="搜索软件、插件或 AI 工具"
          aria-label="搜索资源"
          className="h-9 min-w-0 flex-1 bg-transparent text-sm text-white outline-none placeholder:text-white/45 [&::-webkit-search-cancel-button]:hidden"
        />
        <button
          type="submit"
          disabled={pending}
          className="h-9 shrink-0 rounded-full bg-white px-5 text-xs font-semibold tracking-wider text-black transition-colors hover:bg-[#d6e0ff] disabled:opacity-60"
        >
          {pending ? "搜索中" : "SEARCH ↗"}
        </button>
      </form>
    );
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
