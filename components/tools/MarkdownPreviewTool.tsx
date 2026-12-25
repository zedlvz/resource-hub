"use client";

import { Fragment, useMemo, useState, type ReactNode } from "react";

import { Textarea } from "@/components/ui/textarea";
import { parseMarkdown, type BlockNode, type InlineNode } from "@/lib/tools/markdown-lite";

const SAMPLE = `# 项目周报标题

这是一段 **加粗文本**、*斜体*、~~删除线~~ 与 \`inline code\` 的混排示例。

- 支持无序列表
- 支持 [安全链接](https://example.com)
- 原始 HTML（如 <script>alert(1)</script>）只按纯文本展示

> 引用块：专注本地优先的小工具集合。

| 功能 | 状态 | 说明 |
| --- | --- | --- |
| 表格渲染 | 支持 | 基础 GFM 表格 |
| 代码块 | 支持 | 等宽字体高亮块 |

\`\`\`ts
export const answer: number = 42;
\`\`\`
`;

function renderInline(nodes: InlineNode[]): ReactNode {
  return nodes.map((node, idx) => {
    const key = idx;
    switch (node.type) {
      case "text":
        return <Fragment key={key}>{node.text}</Fragment>;
      case "code":
        return (
          <code
            key={key}
            className="rounded-xs bg-subtle px-1.5 py-0.5 font-mono text-[0.9em] text-primary"
          >
            {node.text}
          </code>
        );
      case "strong":
        return (
          <strong key={key} className="font-semibold text-ink">
            {renderInline(node.children)}
          </strong>
        );
      case "em":
        return <em key={key}>{renderInline(node.children)}</em>;
      case "del":
        return (
          <del key={key} className="text-ink-muted">
            {renderInline(node.children)}
          </del>
        );
      case "link":
        return (
          <a
            key={key}
            href={node.href}
            target={node.href.startsWith("http") ? "_blank" : undefined}
            rel={node.href.startsWith("http") ? "noopener noreferrer" : undefined}
            className="text-primary underline underline-offset-2"
          >
            {renderInline(node.children)}
          </a>
        );
    }
  });
}

function renderBlocks(blocks: BlockNode[]): ReactNode {
  return blocks.map((block, idx) => {
    switch (block.type) {
      case "heading": {
        const Tag = `h${Math.min(6, Math.max(1, block.level))}` as
          "h1" | "h2" | "h3" | "h4" | "h5" | "h6";
        const size =
          block.level === 1
            ? "text-2xl"
            : block.level === 2
              ? "text-xl"
              : block.level === 3
                ? "text-lg"
                : "text-base";
        return (
          <Tag key={idx} className={`mb-2 mt-4 font-semibold text-ink ${size}`}>
            {renderInline(block.children)}
          </Tag>
        );
      }
      case "p":
        return (
          <p key={idx} className="my-2 text-13 leading-6 text-ink">
            {renderInline(block.children)}
          </p>
        );
      case "ul":
        return (
          <ul key={idx} className="my-2 list-disc space-y-1 pl-6 text-13 text-ink">
            {block.items.map((item, i) => (
              <li key={i}>{renderInline(item)}</li>
            ))}
          </ul>
        );
      case "ol":
        return (
          <ol key={idx} className="my-2 list-decimal space-y-1 pl-6 text-13 text-ink">
            {block.items.map((item, i) => (
              <li key={i}>{renderInline(item)}</li>
            ))}
          </ol>
        );
      case "code":
        return (
          <pre
            key={idx}
            className="my-3 overflow-x-auto rounded-md border border-line bg-surface p-3 font-mono text-12 text-ink"
          >
            {block.text}
          </pre>
        );
      case "quote":
        return (
          <blockquote
            key={idx}
            className="my-3 border-l-4 border-primary/60 pl-3 text-ink-secondary"
          >
            {renderBlocks(block.children)}
          </blockquote>
        );
      case "hr":
        return <hr key={idx} className="my-4 border-line" />;
      case "table":
        return (
          <div key={idx} className="my-3 overflow-x-auto">
            <table className="w-full border-collapse border border-line text-12">
              <thead>
                <tr className="bg-subtle">
                  {block.headers.map((h, i) => (
                    <th
                      key={i}
                      className="border border-line px-2.5 py-1.5 text-left font-semibold text-ink"
                    >
                      {renderInline(h)}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {block.rows.map((row, ri) => (
                  <tr key={ri}>
                    {row.map((cell, ci) => (
                      <td key={ci} className="border border-line px-2.5 py-1.5 text-ink">
                        {renderInline(cell)}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        );
    }
  });
}

export function MarkdownPreviewTool() {
  const [input, setInput] = useState(SAMPLE);
  const ast = useMemo(() => parseMarkdown(input), [input]);

  return (
    <div className="space-y-3">
      <p className="text-12 text-ink-muted">
        安全模式：不使用 HTML 注入（无 dangerouslySetInnerHTML），原始 HTML
        标签按纯文本显示，链接经安全校验。
      </p>
      <div className="grid gap-3 lg:grid-cols-2">
        <Textarea
          value={input}
          onChange={(e) => setInput(e.target.value)}
          rows={18}
          className="font-mono text-13"
          aria-label="Markdown 源码"
        />
        <div className="min-h-[380px] overflow-auto rounded-md border border-line bg-surface p-4">
          {renderBlocks(ast)}
        </div>
      </div>
    </div>
  );
}
