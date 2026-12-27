import type { ReactNode } from "react";
import { ButtonPathLight } from "@/components/ui/ButtonPathLight";

type LinkRow = {
  kind: "link";
  names: string[];
  notes: string[];
  url: string;
  download: boolean;
};
type InlinePart = { text: string; url?: string };
type TextRow = { kind: "text"; text: string; bullet: boolean };
type InlineRow = { kind: "inline"; parts: InlinePart[] };
type Row = LinkRow | TextRow | InlineRow;

// 只匹配 ASCII URL 字符（全角括号/中文说明不并入链接）；尾随标点由 trimUrl 截掉
const URL_BODY = "https?://[A-Za-z0-9\\-._~:/?#\\[\\]@!$&'()*+,;=%]+";
const URL_RE = new RegExp(URL_BODY, "g");
const COLON_URL_RE = new RegExp(`^([^：:]{1,60}?)[：:]\\s*(${URL_BODY})\\s*(.*)$`);

function trimUrl(raw: string): string {
  let u = raw.trim();
  while (/[)\]）),.。;；、!！?？]$/.test(u)) u = u.slice(0, -1);
  return u;
}

export function normalizeUrl(url: string): string {
  return url.trim().replace(/\/+$/, "").toLowerCase();
}

function domainOf(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return "";
  }
}

function cleanName(name: string): string {
  let n = name
    .replace(/^[-*•·]\s*/, "")
    .replace(/\s*\/\s*入口\s*$/, "")
    .replace(/\s*\/\s*官网\s*$/, "")
    .replace(/[：:]\s*$/, "")
    .trim();
  if (!n) n = "打开链接";
  const map: Record<string, string> = {
    "官方主页 / 入口": "官方主页",
    官方主页: "官方主页",
    "官网 / 入口": "官方网站",
    "GitHub 源码仓库": "GitHub 源码仓库",
    "GitHub 仓库": "GitHub 源码仓库",
    "Releases 发布页": "Releases 发布页",
  };
  return map[n] ?? n;
}

function displayName(row: LinkRow): string {
  const names = row.names.filter(Boolean);
  if (names.length <= 1) return names[0] ?? "打开链接";
  const repo = names.find((n) => /GitHub.*源码/.test(n) || /源码仓库/.test(n));
  if (repo) return repo;
  const home = names.find((n) => /官方主页|官网|官方网站/.test(n));
  if (home) return `GitHub 源码 / ${home}`;
  return names.slice(0, 2).join(" / ");
}

function isDownload(url: string): boolean {
  return /\/releases\/download\/|\.(zip|exe|dmg|msi|AppImage)(\?|#|$)/i.test(url);
}

function parseRows(text: string): Row[] {
  const lines = text.split(/\r?\n/);
  const rows: Row[] = [];
  const linkIndex = new Map<string, LinkRow>();
  for (const raw of lines) {
    const trimmed = raw.trim();
    if (!trimmed) continue;
    const bullet = /^[-*•·]\s*/.test(trimmed);
    const line = trimmed.replace(/^[-*•·]\s*/, "").trim();
    if (!line) continue;
    const colon = COLON_URL_RE.exec(line);
    if (colon) {
      const url = trimUrl(colon[2]);
      const note = colon[3].trim();
      if (/^https?:\/\/[^\s/]+/i.test(url)) {
        const key = normalizeUrl(url);
        const name = cleanName(colon[1]);
        const existing = linkIndex.get(key);
        if (existing) {
          if (!existing.names.includes(name)) existing.names.push(name);
          if (note && !existing.notes.includes(note)) existing.notes.push(note);
          existing.download = existing.download || isDownload(url);
        } else {
          const row: LinkRow = {
            kind: "link",
            names: [name],
            notes: note ? [note] : [],
            url,
            download: isDownload(url),
          };
          linkIndex.set(key, row);
          rows.push(row);
        }
        continue;
      }
    }
    URL_RE.lastIndex = 0;
    if (URL_RE.test(line)) {
      URL_RE.lastIndex = 0;
      const parts: InlinePart[] = [];
      let last = 0;
      let match: RegExpExecArray | null = URL_RE.exec(line);
      while (match) {
        const start = match.index;
        const rawUrl = match[0];
        const end = start + rawUrl.length;
        if (start > last) parts.push({ text: line.slice(last, start) });
        const url = trimUrl(rawUrl);
        const trailing = rawUrl.slice(url.length);
        parts.push({ text: url, url });
        if (trailing) parts.push({ text: trailing });
        last = end;
        match = URL_RE.exec(line);
      }
      if (last < line.length) parts.push({ text: line.slice(last) });
      rows.push({ kind: "inline", parts });
      continue;
    }
    rows.push({ kind: "text", text: line, bullet });
  }
  return rows;
}

/** 详情描述纯 React 渲染：行内 URL / 「名称：URL」渲染为可点直达链接，同 URL 去重合并；不用 innerHTML */
export function RichLines({ text }: { text: string }) {
  const rows = parseRows(text);
  const nodes: ReactNode[] = rows.map((row, i) => {
    if (row.kind === "link") {
      const host = domainOf(row.url);
      return (
        <a
          key={`l-${i}`}
          href={row.url}
          target="_blank"
          rel="noopener noreferrer"
          data-rich-link=""
          className="micro-press micro-press-sm group relative flex w-full min-w-0 flex-col gap-1 overflow-hidden rounded-xl border border-white/12 bg-white/[0.04] px-3.5 py-2.5 no-underline transition-colors hover:border-white/30 hover:bg-white/[0.08]"
        >
          <span className="relative z-10 flex w-full min-w-0 items-center gap-3">
            <span
              aria-hidden="true"
              className="flex size-7 shrink-0 items-center justify-center rounded-full border border-white/15 text-[11px] text-white/70 group-hover:text-white"
            >
              ↗
            </span>
            <span className="flex min-w-0 flex-1 items-center gap-2">
              <span className="truncate text-[13px] font-medium text-white/90">
                {displayName(row)}
              </span>
              {row.download ? (
                <span className="shrink-0 rounded-full border border-white/20 px-2 py-0.5 text-[9px] uppercase tracking-[0.12em] text-white/60">
                  直接下载
                </span>
              ) : null}
            </span>
            <span className="hidden shrink-0 font-mono text-[10px] tracking-[0.04em] text-white/40 sm:inline">
              {host}
            </span>
          </span>
          {row.notes.length ? (
            <span className="relative z-10 pl-10 text-xs leading-relaxed text-ink-muted">
              {row.notes.join(" ")}
            </span>
          ) : null}
          <ButtonPathLight />
        </a>
      );
    }
    if (row.kind === "inline") {
      return (
        <p
          key={`i-${i}`}
          className="whitespace-pre-wrap break-words text-sm leading-relaxed text-ink-secondary"
        >
          {row.parts.map((part, j) =>
            part.url ? (
              <a
                key={j}
                href={part.url}
                target="_blank"
                rel="noopener noreferrer"
                className="break-all text-sky-300 underline decoration-sky-300/40 underline-offset-2 transition-colors hover:text-sky-200"
              >
                {part.text.replace(/^https?:\/\//, "")}
              </a>
            ) : (
              <span key={j}>{part.text}</span>
            ),
          )}
        </p>
      );
    }
    return row.bullet ? (
      <div
        key={`t-${i}`}
        className="flex items-start gap-2.5 text-sm leading-relaxed text-ink-secondary"
      >
        <span aria-hidden="true" className="mt-[0.62em] size-1 shrink-0 rounded-full bg-white/40" />
        <span className="min-w-0 flex-1 break-words">{row.text}</span>
      </div>
    ) : (
      <p key={`t-${i}`} className="break-words text-sm leading-relaxed text-ink-secondary">
        {row.text}
      </p>
    );
  });
  return <>{nodes}</>;
}
