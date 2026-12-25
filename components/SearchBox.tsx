"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

export function SearchBox({ initial = "", className }: { initial?: string; className?: string }) {
  const router = useRouter();
  const [keyword, setKeyword] = useState(initial);
  const [pending, startTransition] = useTransition();

  function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const params = new URLSearchParams();
    if (keyword.trim()) params.set("keyword", keyword.trim());
    startTransition(() => {
      router.push(params.size ? `/resources?${params.toString()}` : "/resources");
    });
  }

  return (
    <form
      onSubmit={onSubmit}
      role="search"
      className={cn("flex w-full items-center gap-2", className)}
    >
      <Input
        type="search"
        value={keyword}
        onChange={(event) => setKeyword(event.target.value)}
        placeholder="搜索软件、插件或 AI 工具"
        aria-label="搜索资源"
        className="h-10"
      />
      <Button type="submit" size="lg" loading={pending} className="shrink-0">
        {pending ? "搜索中..." : "搜索"}
      </Button>
    </form>
  );
}
