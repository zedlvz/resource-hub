import * as React from "react";
import { InboxIcon, SearchXIcon, ShieldAlertIcon } from "lucide-react";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import { cn } from "@/lib/utils";

type EmptyKind = "empty" | "no-results" | "permission";

const COPY: Record<EmptyKind, { title: string; description: string }> = {
  empty: {
    title: "暂无数据",
    description: "当前还没有可展示的内容。",
  },
  "no-results": {
    title: "没有符合条件的结果",
    description: "可以调整关键词或清空筛选条件后重试。",
  },
  permission: {
    title: "权限不足",
    description: "当前账号无权查看此内容，请登录或返回公开区域。",
  },
};

const ICONS: Record<EmptyKind, typeof InboxIcon> = {
  empty: InboxIcon,
  "no-results": SearchXIcon,
  permission: ShieldAlertIcon,
};

export interface EmptyStateProps extends React.ComponentProps<typeof Empty> {
  kind?: EmptyKind;
  title?: string;
  description?: string;
  /** Exactly one clear next-step action. */
  action?: React.ReactNode;
  /** dusk: 首页深红底上的深色变体。 */
  tone?: "default" | "dusk";
}

function EmptyState({
  kind = "empty",
  title,
  description,
  action,
  tone = "default",
  className,
  ...props
}: EmptyStateProps) {
  const Icon = ICONS[kind];
  const copy = COPY[kind];
  const dusk = tone === "dusk";

  return (
    <Empty className={cn(dusk && "border-dusk-line bg-dusk-surface", className)} {...props}>
      <EmptyHeader>
        <EmptyMedia
          variant="icon"
          className={dusk ? "bg-dusk-bg text-dusk-ink-secondary" : undefined}
        >
          <Icon />
        </EmptyMedia>
        <EmptyTitle className={dusk ? "text-dusk-ink" : undefined}>
          {title ?? copy.title}
        </EmptyTitle>
        <EmptyDescription className={dusk ? "text-dusk-ink-secondary" : undefined}>
          {description ?? copy.description}
        </EmptyDescription>
      </EmptyHeader>
      {action && <EmptyContent>{action}</EmptyContent>}
    </Empty>
  );
}

export { EmptyState };
