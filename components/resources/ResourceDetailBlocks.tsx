import Link from "next/link";
import { ArrowUpRight } from "lucide-react";

import { ResourceCard } from "@/components/ResourceCard";
import { Badge, statusVariant } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { RESOURCE_STATUS_LABELS, RESOURCE_TYPE_LABELS } from "@/lib/labels";
import type { getResourceDetail, ResourceCardData } from "@/lib/resource-service";

type DetailResource = NonNullable<Awaited<ReturnType<typeof getResourceDetail>>>["resource"];

function stripPrefix(text: string): string {
  return text.replace(/^【[^】]+】\s*/, "").trim();
}

function splitDescription(description: string) {
  const what: string[] = [];
  const how: string[] = [];
  const maintenance: string[] = [];
  const general: string[] = [];

  for (const block of description.split(/\n{2,}/)) {
    const text = block.trim();
    if (!text) continue;
    if (/^(【怎么用起来】|怎么用起来)/.test(text)) how.push(stripPrefix(text));
    else if (/^(【维护|维护与授权|【维护状态】)/.test(text)) maintenance.push(stripPrefix(text));
    else if (/^(【它是什么】|它是什么)/.test(text)) what.push(stripPrefix(text));
    else general.push(text);
  }
  return { what, how, maintenance, general };
}

function formatTime(value: Date | null | undefined): string {
  return value ? value.toLocaleString("zh-CN", { hour12: false }) : "未记录";
}

/** 详情页四块结构：它是什么 / 怎么用起来 / 维护状态 / 替代品。只展示已有字段，不编造信息。 */
export function ResourceDetailBlocks({
  item,
  alternatives,
}: {
  item: DetailResource;
  alternatives: ResourceCardData[];
}) {
  const parts = splitDescription(item.description);
  const entryLinks = [
    { label: "访问官网 / 项目主页", url: item.officialUrl },
    { label: "查看 GitHub 仓库", url: item.githubUrl },
    { label: "阅读官方文档", url: item.docsUrl },
    { label: "前往下载页", url: item.downloadUrl },
    { label: "查看相关教程", url: item.tutorialUrl },
  ].filter((link): link is { label: string; url: string } => Boolean(link.url));
  const rating = item.ratingAvg !== null ? Number(item.ratingAvg).toFixed(2) : "暂无评分";

  return (
    <div className="space-y-6">
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <section className="space-y-3 p-4 sm:p-6" aria-labelledby="detail-what">
            <h2 id="detail-what" className="text-lg font-semibold text-ink">
              它是什么
            </h2>
            <p className="text-sm font-medium text-ink">{item.tagline}</p>
            {parts.general.length > 0 ? (
              <div className="space-y-2 text-sm leading-relaxed text-ink-secondary">
                {parts.general.map((p, i) => (
                  <p key={i} className="whitespace-pre-wrap">
                    {p}
                  </p>
                ))}
              </div>
            ) : null}
            {parts.what.map((text, i) => (
              <p
                key={`w-${i}`}
                className="whitespace-pre-wrap text-sm leading-relaxed text-ink-secondary"
              >
                {text}
              </p>
            ))}
            <dl className="grid grid-cols-2 gap-x-4 gap-y-3 border-t border-line pt-3 text-13">
              <div>
                <dt className="text-12 text-ink-muted">支持平台</dt>
                <dd className="mt-0.5 break-words text-ink">
                  {item.platforms.join(" / ") || "未标注"}
                </dd>
              </div>
              <div>
                <dt className="text-12 text-ink-muted">资源类型</dt>
                <dd className="mt-0.5 text-ink">
                  {RESOURCE_TYPE_LABELS[item.resourceType] ?? item.resourceType}
                </dd>
              </div>
              <div>
                <dt className="text-12 text-ink-muted">授权类型</dt>
                <dd className="mt-0.5 break-words text-ink">{item.licenseType ?? "未知"}</dd>
              </div>
              <div>
                <dt className="text-12 text-ink-muted">是否开源</dt>
                <dd className="mt-0.5 text-ink">{item.isOpenSource ? "是" : "否"}</dd>
              </div>
            </dl>
          </section>
        </Card>

        <Card>
          <section className="space-y-3 p-4 sm:p-6" aria-labelledby="detail-how">
            <h2 id="detail-how" className="text-lg font-semibold text-ink">
              怎么用起来
            </h2>
            {parts.how.length > 0 ? (
              parts.how.map((text, i) => (
                <p
                  key={i}
                  className="whitespace-pre-wrap text-sm leading-relaxed text-ink-secondary"
                >
                  {text}
                </p>
              ))
            ) : (
              <p className="text-sm text-ink-secondary">
                可通过以下官方入口获取与使用，具体安装配置步骤请以官方文档说明为准。
              </p>
            )}
            {entryLinks.length > 0 ? (
              <ul className="space-y-2 pt-1">
                {entryLinks.map((link) => (
                  <li key={link.label}>
                    <a
                      href={link.url}
                      target="_blank"
                      rel="noopener noreferrer nofollow"
                      className="inline-flex items-center gap-1 text-13 text-primary hover:underline"
                    >
                      {link.label}
                      <ArrowUpRight aria-hidden="true" className="size-3.5" />
                    </a>
                  </li>
                ))}
              </ul>
            ) : null}
            <p className="text-12 text-ink-muted">
              外部链接指向第三方站点，下载与使用前请自行核对来源。
            </p>
          </section>
        </Card>
      </div>

      <Card>
        <section className="space-y-4 p-4 sm:p-6" aria-labelledby="detail-maintenance">
          <h2 id="detail-maintenance" className="text-lg font-semibold text-ink">
            维护状态
          </h2>
          <dl className="grid gap-x-6 gap-y-4 text-sm sm:grid-cols-3">
            <div className="space-y-1">
              <dt className="text-12 text-ink-muted">收录版本</dt>
              <dd className="break-words text-ink">{item.version ?? "未标注"}</dd>
            </div>
            <div className="space-y-1">
              <dt className="text-12 text-ink-muted">本站审核时间</dt>
              <dd className="meta text-ink">{formatTime(item.reviewedAt)}</dd>
            </div>
            <div className="space-y-1">
              <dt className="text-12 text-ink-muted">本站收录时间</dt>
              <dd className="meta text-ink">{formatTime(item.createdAt)}</dd>
            </div>
            <div className="space-y-1">
              <dt className="text-12 text-ink-muted">当前状态</dt>
              <dd>
                <Badge variant={statusVariant(item.status)}>
                  {RESOURCE_STATUS_LABELS[item.status] ?? item.status}
                </Badge>
              </dd>
            </div>
            <div className="space-y-1">
              <dt className="text-12 text-ink-muted">提交者</dt>
              <dd className="break-words text-ink">{item.submitter.nickname}</dd>
            </div>
            <div className="space-y-1">
              <dt className="text-12 text-ink-muted">评分 / 收藏 / 浏览</dt>
              <dd className="meta text-ink">
                {rating} · {item.favoritesCount} 收藏 · {item.viewsCount} 浏览
              </dd>
            </div>
          </dl>
          {parts.maintenance.map((text, i) => (
            <p
              key={`m-${i}`}
              className="whitespace-pre-wrap text-sm leading-relaxed text-ink-secondary"
            >
              {text}
            </p>
          ))}
          <p className="text-12 text-ink-muted">
            注：审核时间仅代表本站人工审核入库时间，不代表上游仓库最近代码提交时间；上游维护活跃度请前往
            GitHub 仓库或官网确认。
          </p>
        </section>
      </Card>

      <section className="space-y-3" aria-labelledby="detail-alternatives">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 id="detail-alternatives" className="text-lg font-semibold text-ink">
              替代品
            </h2>
            <p className="mt-1 text-12 text-ink-muted">
              同一分类「{item.category.name}」下的其他已收录资源
            </p>
          </div>
          <Button asChild variant="ghost" size="sm" className="h-8 px-2 text-primary">
            <Link href={`/resources?category=${encodeURIComponent(item.category.slug)}`}>
              查看该分类全部
            </Link>
          </Button>
        </div>
        {alternatives.length === 0 ? (
          <EmptyState
            kind="empty"
            title="暂无同分类替代品"
            description="该分类下暂时没有更多已审核资源。"
            className="py-8"
          />
        ) : (
          <div className="grid animate-fade-in gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {alternatives.map((resource) => (
              <ResourceCard key={resource.id} resource={resource} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
