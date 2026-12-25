"use client";

import { useMemo, useState } from "react";

import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

const MAX_TEXT_LEN = 20000;
const MAX_MATCHES = 1000;

interface MatchItem {
  index: number;
  text: string;
  groups: string[];
}

function buildSegments(text: string, matches: { start: number; end: number }[]) {
  const segments: { text: string; highlight: boolean; key: number }[] = [];
  let cursor = 0;
  matches.forEach((m, i) => {
    if (m.start > cursor)
      segments.push({ text: text.slice(cursor, m.start), highlight: false, key: i * 2 });
    segments.push({ text: text.slice(m.start, m.end), highlight: true, key: i * 2 + 1 });
    cursor = Math.max(cursor, m.end);
  });
  if (cursor < text.length)
    segments.push({ text: text.slice(cursor), highlight: false, key: matches.length * 2 + 1 });
  return segments;
}

export function RegexTesterTool() {
  const [pattern, setPattern] = useState("\\b\\w+@\\w+\\.\\w+\\b");
  const [flagG, setFlagG] = useState(true);
  const [flagI, setFlagI] = useState(false);
  const [flagM, setFlagM] = useState(true);
  const [text, setText] = useState(
    "联系邮箱：alice@example.com 与 bob@test.org\n备用：support@demo.cn",
  );

  const result = useMemo(() => {
    if (!pattern)
      return {
        error: "",
        matches: [] as MatchItem[],
        spans: [] as { start: number; end: number }[],
      };
    try {
      const flags = `${flagG ? "g" : ""}${flagI ? "i" : ""}${flagM ? "m" : ""}`;
      const re = new RegExp(pattern, flags);
      const matches: MatchItem[] = [];
      const spans: { start: number; end: number }[] = [];
      let m: RegExpExecArray | null;
      while ((m = re.exec(text)) !== null) {
        matches.push({
          index: m.index,
          text: m[0],
          groups: m.slice(1).map((g) => g ?? ""),
        });
        spans.push({ start: m.index, end: m.index + m[0].length });
        if (!flagG || matches.length >= MAX_MATCHES) break;
        if (m[0].length === 0) re.lastIndex += 1; // 零宽匹配防死循环
      }
      return { error: "", matches, spans };
    } catch (err) {
      return {
        error: err instanceof Error ? err.message : "正则表达式语法错误",
        matches: [] as MatchItem[],
        spans: [] as { start: number; end: number }[],
      };
    }
  }, [pattern, flagG, flagI, flagM, text]);

  const segments = useMemo(() => buildSegments(text, result.spans), [text, result.spans]);

  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <div className="flex flex-wrap items-center gap-3">
          <Input
            value={pattern}
            onChange={(e) => setPattern(e.target.value)}
            aria-label="正则表达式"
            placeholder="输入正则表达式，不含两侧斜杠"
            spellCheck={false}
            className="min-w-[220px] flex-1 font-mono"
          />
          <div className="flex items-center gap-3 text-13 text-ink-secondary">
            {[
              { label: "g 全局", checked: flagG, set: setFlagG },
              { label: "i 忽略大小写", checked: flagI, set: setFlagI },
              { label: "m 多行", checked: flagM, set: setFlagM },
            ].map((f) => (
              <label key={f.label} className="flex items-center gap-1">
                <input
                  type="checkbox"
                  checked={f.checked}
                  onChange={(e) => f.set(e.target.checked)}
                />
                {f.label}
              </label>
            ))}
          </div>
        </div>
      </div>

      {result.error ? (
        <p
          role="alert"
          className="rounded-sm border border-danger bg-danger-tint p-3 text-13 text-danger"
        >
          正则无效：{result.error}
        </p>
      ) : (
        <p className="text-13 text-ink-muted">
          共匹配 <span className="font-semibold text-ink">{result.matches.length}</span> 处
          {result.matches.length >= MAX_MATCHES ? `（最多展示 ${MAX_MATCHES} 处）` : ""}
        </p>
      )}

      <div className="grid gap-3 lg:grid-cols-2">
        <div className="space-y-2">
          <p className="text-13 text-ink-muted">测试文本（最多 {MAX_TEXT_LEN} 字符）</p>
          <Textarea
            value={text}
            maxLength={MAX_TEXT_LEN}
            onChange={(e) => setText(e.target.value)}
            aria-label="正则测试文本"
            spellCheck={false}
            className="min-h-[160px] font-mono text-13"
          />
          <p className="text-13 text-ink-muted">高亮预览</p>
          <div className="min-h-[120px] whitespace-pre-wrap break-all rounded-sm border border-line bg-subtle p-3 font-mono text-13 text-ink">
            {segments.map((seg) =>
              seg.highlight ? (
                <span
                  key={seg.key}
                  data-highlight="true"
                  className="rounded-sm bg-primary-tint px-0.5 text-primary underline decoration-primary underline-offset-2"
                >
                  {seg.text || "∅"}
                </span>
              ) : (
                <span key={seg.key}>{seg.text}</span>
              ),
            )}
          </div>
        </div>

        <div className="space-y-2">
          <p className="text-13 text-ink-muted">匹配明细</p>
          {result.matches.length === 0 ? (
            <div className="rounded-sm border border-dashed border-line p-6 text-center text-13 text-ink-muted">
              无匹配结果
            </div>
          ) : (
            <ul className="max-h-[320px] space-y-1.5 overflow-auto pr-1">
              {result.matches.map((m, i) => (
                <li
                  key={`${m.index}-${i}`}
                  className="rounded-sm border border-line bg-subtle px-3 py-2 text-13"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono font-medium text-ink">
                      #{i + 1} {m.text || "（空匹配）"}
                    </span>
                    <span className="meta text-12 text-ink-muted">位置 {m.index}</span>
                  </div>
                  {m.groups.length > 0 ? (
                    <p className="mt-1 text-12 text-ink-muted">捕获分组：{m.groups.join(" | ")}</p>
                  ) : null}
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
