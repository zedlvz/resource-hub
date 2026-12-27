"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Clock, Trash2 } from "lucide-react";

import { ResourceIcon } from "@/components/ResourceIcon";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import {
  clearViewHistory,
  readViewHistory,
  removeView,
  type ViewHistoryItem,
} from "@/lib/view-history";

function formatTime(ts: number): string {
  const d = new Date(ts);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export default function HistoryPage() {
  const [mounted, setMounted] = useState(false);
  const [items, setItems] = useState<ViewHistoryItem[]>([]);

  useEffect(() => {
    setItems(readViewHistory());
    setMounted(true);
    const sync = () => setItems(readViewHistory());
    window.addEventListener("view-history-change", sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener("view-history-change", sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  return (
    <section className="mx-auto w-full max-w-4xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-1">
          <h1 className="display text-ink">浏览历史</h1>
          <p className="text-sm text-ink-secondary">
            仅保存在当前浏览器本地，最多记录最近 50 个访问过的资源详情页。
          </p>
        </div>
        {mounted && items.length > 0 ? (
          <Button
            variant="outline"
            size="sm"
            onClick={() => clearViewHistory()}
            className="gap-1.5"
          >
            <Trash2 aria-hidden="true" className="size-3.5" />
            清空历史
          </Button>
        ) : null}
      </div>

      {!mounted ? (
        <Card className="border-white/10 bg-surface p-6 text-sm text-ink-muted">
          正在读取本地浏览记录…
        </Card>
      ) : items.length === 0 ? (
        <EmptyState
          className="rounded-md border border-white/10 bg-surface"
          title="暂无浏览历史"
          description="打开任意资源详情页后，会自动记录在这里，方便下次找回。"
          action={
            <Button asChild size="sm">
              <Link href="/resources">去资源列表看看</Link>
            </Button>
          }
        />
      ) : (
        <ul className="space-y-3" aria-label="浏览历史列表">
          {items.map((item) => (
            <li key={item.id}>
              <Card className="flex items-start gap-4 border-white/10 bg-surface p-4 transition-colors duration-200 hover:border-white/[0.24] sm:p-5">
                <ResourceIcon
                  name={item.name}
                  iconUrl={item.iconUrl}
                  className="size-12 shrink-0 text-lg"
                />
                <div className="min-w-0 flex-1 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <Link
                      href={`/resources/${item.id}`}
                      className="truncate text-base font-medium text-ink hover:text-primary hover:underline"
                    >
                      {item.name}
                    </Link>
                    <Badge variant="secondary">{item.categoryName}</Badge>
                  </div>
                  <p className="line-clamp-2 text-sm text-ink-secondary">{item.tagline}</p>
                  <p className="flex items-center gap-1 text-12 text-ink-muted">
                    <Clock aria-hidden="true" className="size-3" />
                    最近浏览：{formatTime(item.viewedAt)}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <Button asChild variant="ghost" size="sm">
                    <Link href={`/resources/${item.id}`}>查看</Link>
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    aria-label={`移除 ${item.name} 的浏览记录`}
                    onClick={() => removeView(item.id)}
                  >
                    <Trash2 aria-hidden="true" className="size-3.5" />
                  </Button>
                </div>
              </Card>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
