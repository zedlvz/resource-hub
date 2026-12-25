import * as React from "react";

import { Card } from "@/components/ui/card";

interface LegalMetaItem {
  label: string;
  value: string;
}

interface LegalArticleProps {
  title: string;
  summary: string;
  meta: LegalMetaItem[];
  children: React.ReactNode;
}

/** 合规页统一外壳：标题、说明、站名/邮箱/生效日期元信息与章节正文。 */
export function LegalArticle({ title, summary, meta, children }: LegalArticleProps) {
  return (
    <article className="mx-auto w-full max-w-3xl space-y-5">
      <header className="space-y-1.5">
        <h1 className="display text-xl text-ink">{title}</h1>
        <p className="text-13 leading-6 text-ink-secondary">{summary}</p>
      </header>
      <Card className="p-4 sm:p-6">
        <dl className="grid grid-cols-1 gap-x-6 gap-y-1 text-13 sm:grid-cols-[auto_1fr]">
          {meta.map((item) => (
            <React.Fragment key={item.label}>
              <dt className="text-ink-muted">{item.label}</dt>
              <dd className="min-w-0 break-words text-ink-secondary">{item.value}</dd>
            </React.Fragment>
          ))}
        </dl>
        <div className="mt-5 space-y-7 border-t border-line pt-5">{children}</div>
      </Card>
    </article>
  );
}

interface LegalSectionProps {
  title: string;
  children: React.ReactNode;
}

/** 合规页章节：二级标题 + 正文（段落、列表、加粗由调用方以结构化 JSX 传入）。 */
export function LegalSection({ title, children }: LegalSectionProps) {
  return (
    <section className="space-y-2.5">
      <h2 className="text-base font-semibold text-ink">{title}</h2>
      <div className="space-y-2 text-sm leading-7 text-ink-secondary [&_strong]:font-medium [&_strong]:text-ink">
        {children}
      </div>
    </section>
  );
}
