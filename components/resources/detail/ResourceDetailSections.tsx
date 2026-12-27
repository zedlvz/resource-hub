import { Badge, statusVariant } from "@/components/ui/badge";
import { ResourceChapter } from "@/components/resources/detail/ResourceChapter";
import { RichLines } from "@/components/resources/detail/RichLines";
import type { DetailResource } from "@/components/resources/detail/ResourceHero";
import type { DescPart } from "@/lib/description-sections";
import { splitDescription } from "@/lib/description-sections";
import { RESOURCE_STATUS_LABELS, RESOURCE_TYPE_LABELS } from "@/lib/labels";

function formatTime(value: Date | null | undefined): string {
  return value ? value.toLocaleString("zh-CN", { hour12: false }) : "未记录";
}

function PartList({ parts }: { parts: DescPart[] }) {
  return (
    <div className="space-y-4">
      {parts.map((part, i) => (
        <div key={i} className="space-y-1.5">
          {part.heading ? (
            <h3 className="text-sm font-semibold text-white">{part.heading}</h3>
          ) : null}
          <RichLines text={part.text} />
        </div>
      ))}
    </div>
  );
}

function SpecTile({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="rounded-md border border-white/10 bg-[#0b0e13] p-3">
      <dt className="text-12 text-ink-muted">{label}</dt>
      <dd className="mt-1 break-words text-13 text-ink">{children}</dd>
    </div>
  );
}

/**
 * 详情主体三章节 + 截图 + 归位的下载面板。
 * 章节正文由 RichLines 渲染：行内网址/「名称：URL」转为可点直达链接并同 URL 去重（不再是裸文本）。
 */
export function ResourceDetailSections({
  item,
  downloadPanel,
}: {
  item: DetailResource;
  downloadPanel: React.ReactNode;
}) {
  const parts = splitDescription(item.description);
  const screenshots = Array.isArray(item.screenshots)
    ? item.screenshots.filter((url): url is string => typeof url === "string")
    : [];

  return (
    <div>
      <ResourceChapter id="chapter-what" kicker="01 — OVERVIEW" title="它是什么">
        {parts.what.length > 0 ? (
          <PartList parts={parts.what} />
        ) : (
          <p className="text-sm leading-relaxed text-ink-secondary">{item.tagline}</p>
        )}
        <dl className="grid grid-cols-2 gap-3 pt-2 sm:grid-cols-4">
          <SpecTile label="支持平台">{item.platforms.join(" / ") || "未标注"}</SpecTile>
          <SpecTile label="资源类型">
            {RESOURCE_TYPE_LABELS[item.resourceType] ?? item.resourceType}
          </SpecTile>
          <SpecTile label="授权类型">{item.licenseType ?? "未知"}</SpecTile>
          <SpecTile label="是否开源">{item.isOpenSource ? "是" : "否"}</SpecTile>
        </dl>
      </ResourceChapter>

      {screenshots.length > 0 ? (
        <ResourceChapter id="chapter-screenshots" kicker="SCREENSHOTS" title="界面截图">
          <div className="grid gap-4 sm:grid-cols-2">
            {screenshots.map((url, index) => (
              <figure
                key={`${url}-${index}`}
                className="aspect-[16/9] w-full overflow-hidden rounded-md border border-white/10 bg-black"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={url}
                  alt={`${item.name} 截图 ${index + 1}`}
                  loading="lazy"
                  className="h-full w-full object-cover"
                />
              </figure>
            ))}
          </div>
        </ResourceChapter>
      ) : null}

      <ResourceChapter id="chapter-how" kicker="02 — GETTING STARTED" title="怎么用起来">
        {parts.how.length > 0 ? (
          <PartList parts={parts.how} />
        ) : (
          <p className="text-sm leading-relaxed text-ink-secondary">
            可通过页面上方「官网」「文档」「下载页」等官方入口获取安装与使用说明，具体配置步骤请以官方文档为准。
          </p>
        )}
        <div data-download-slot="" className="pt-3">
          {downloadPanel}
        </div>
      </ResourceChapter>

      <ResourceChapter id="chapter-maintenance" kicker="03 — MAINTENANCE" title="维护信息">
        {parts.maintenance.length > 0 ? <PartList parts={parts.maintenance} /> : null}
        <dl className="grid grid-cols-2 gap-3 pt-2 sm:grid-cols-3">
          <SpecTile label="收录版本">{item.version ?? "未标注"}</SpecTile>
          <SpecTile label="本站审核时间">{formatTime(item.reviewedAt)}</SpecTile>
          <SpecTile label="本站收录时间">{formatTime(item.createdAt)}</SpecTile>
          <SpecTile label="当前状态">
            <Badge variant={statusVariant(item.status)}>
              {RESOURCE_STATUS_LABELS[item.status] ?? item.status}
            </Badge>
          </SpecTile>
          <SpecTile label="提交者">{item.submitter.nickname}</SpecTile>
          <SpecTile label="浏览次数">{item.viewsCount} 次</SpecTile>
        </dl>
        <p className="text-12 text-ink-muted">
          注：审核时间仅代表本站人工审核入库时间，不代表上游仓库最近代码提交时间；上游维护活跃度请前往
          GitHub 仓库或官网确认。
        </p>
      </ResourceChapter>
    </div>
  );
}
