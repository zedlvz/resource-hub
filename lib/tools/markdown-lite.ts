import { isSafeUrl } from "@/lib/validation";

/**
 * 安全的 Markdown 子集解析为纯数据 AST。
 * 原始 HTML 不作为 HTML 执行，仅作为普通文本显示；链接经过安全校验。
 */
export type InlineNode =
  | { type: "text"; text: string }
  | { type: "code"; text: string }
  | { type: "strong"; children: InlineNode[] }
  | { type: "em"; children: InlineNode[] }
  | { type: "del"; children: InlineNode[] }
  | { type: "link"; href: string; children: InlineNode[] };

export type BlockNode =
  | { type: "heading"; level: number; children: InlineNode[] }
  | { type: "p"; children: InlineNode[] }
  | { type: "ul"; items: InlineNode[][] }
  | { type: "ol"; items: InlineNode[][] }
  | { type: "code"; lang: string; text: string }
  | { type: "quote"; children: BlockNode[] }
  | { type: "hr" }
  | { type: "table"; headers: InlineNode[][]; rows: InlineNode[][][] };

function safeHref(raw: string): string | null {
  const href = raw.trim();
  if (href.startsWith("#") || href.startsWith("/")) return href;
  return isSafeUrl(href) ? href : null;
}

export function parseInline(text: string): InlineNode[] {
  const nodes: InlineNode[] = [];
  let i = 0;
  let plain = "";
  const flush = () => {
    if (plain) {
      nodes.push({ type: "text", text: plain });
      plain = "";
    }
  };
  while (i < text.length) {
    const rest = text.slice(i);
    if (rest.startsWith("`")) {
      const end = rest.indexOf("`", 1);
      if (end !== -1) {
        flush();
        nodes.push({ type: "code", text: rest.slice(1, end) });
        i += end + 1;
        continue;
      }
    }
    if (rest.startsWith("**")) {
      const end = rest.indexOf("**", 2);
      if (end !== -1) {
        flush();
        nodes.push({ type: "strong", children: parseInline(rest.slice(2, end)) });
        i += end + 2;
        continue;
      }
    }
    if (rest.startsWith("~~")) {
      const end = rest.indexOf("~~", 2);
      if (end !== -1) {
        flush();
        nodes.push({ type: "del", children: parseInline(rest.slice(2, end)) });
        i += end + 2;
        continue;
      }
    }
    if (rest.startsWith("*")) {
      const end = rest.indexOf("*", 1);
      if (end > 1) {
        flush();
        nodes.push({ type: "em", children: parseInline(rest.slice(1, end)) });
        i += end + 1;
        continue;
      }
    }
    if (rest.startsWith("[")) {
      const closeBracket = rest.indexOf("](");
      if (closeBracket !== -1) {
        const closeParen = rest.indexOf(")", closeBracket + 2);
        if (closeParen !== -1) {
          const label = rest.slice(1, closeBracket);
          const url = rest.slice(closeBracket + 2, closeParen);
          const href = safeHref(url);
          flush();
          if (href) nodes.push({ type: "link", href, children: parseInline(label) });
          else nodes.push({ type: "text", text: `[${label}](${url})` });
          i += closeParen + 1;
          continue;
        }
      }
    }
    plain += text[i];
    i++;
  }
  flush();
  return nodes;
}

function splitTableRow(line: string): string[] {
  return line
    .trim()
    .replace(/^\|/, "")
    .replace(/\|$/, "")
    .split("|")
    .map((cell) => cell.trim());
}

export function parseMarkdown(input: string): BlockNode[] {
  const lines = input.replace(/\r\n/g, "\n").split("\n");
  const blocks: BlockNode[] = [];
  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    if (line.trim() === "") {
      i++;
      continue;
    }
    if (line.trim().startsWith("```")) {
      const lang = line.trim().slice(3).trim();
      const buf: string[] = [];
      i++;
      while (i < lines.length && !lines[i].trim().startsWith("```")) {
        buf.push(lines[i]);
        i++;
      }
      i++; // skip closing fence if present
      blocks.push({ type: "code", lang, text: buf.join("\n") });
      continue;
    }
    const headingMatch = line.match(/^(#{1,6})\s+(.*)$/);
    if (headingMatch) {
      blocks.push({
        type: "heading",
        level: headingMatch[1].length,
        children: parseInline(headingMatch[2]),
      });
      i++;
      continue;
    }
    if (/^(-{3,}|\*{3,}|_{3,})\s*$/.test(line.trim())) {
      blocks.push({ type: "hr" });
      i++;
      continue;
    }
    if (line.trim().startsWith(">")) {
      const quoted: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith(">")) {
        quoted.push(lines[i].trim().replace(/^>\s?/, ""));
        i++;
      }
      blocks.push({ type: "quote", children: parseMarkdown(quoted.join("\n")) });
      continue;
    }
    if (
      line.includes("|") &&
      i + 1 < lines.length &&
      /^\s*\|?[\s:-]+\|[\s|:-]*$/.test(lines[i + 1]) &&
      lines[i + 1].includes("-")
    ) {
      const headers = splitTableRow(line).map(parseInline);
      i += 2;
      const rows: InlineNode[][][] = [];
      while (i < lines.length && lines[i].trim() !== "" && lines[i].includes("|")) {
        rows.push(splitTableRow(lines[i]).map(parseInline));
        i++;
      }
      blocks.push({ type: "table", headers, rows });
      continue;
    }
    if (/^\s*[-*+]\s+/.test(line)) {
      const items: InlineNode[][] = [];
      while (i < lines.length && /^\s*[-*+]\s+/.test(lines[i])) {
        items.push(parseInline(lines[i].replace(/^\s*[-*+]\s+/, "")));
        i++;
      }
      blocks.push({ type: "ul", items });
      continue;
    }
    if (/^\s*\d+\.\s+/.test(line)) {
      const items: InlineNode[][] = [];
      while (i < lines.length && /^\s*\d+\.\s+/.test(lines[i])) {
        items.push(parseInline(lines[i].replace(/^\s*\d+\.\s+/, "")));
        i++;
      }
      blocks.push({ type: "ol", items });
      continue;
    }
    const para: string[] = [];
    while (
      i < lines.length &&
      lines[i].trim() !== "" &&
      !lines[i].trim().startsWith("```") &&
      !/^(#{1,6})\s+/.test(lines[i]) &&
      !/^\s*[-*+]\s+/.test(lines[i]) &&
      !/^\s*\d+\.\s+/.test(lines[i]) &&
      !lines[i].trim().startsWith(">")
    ) {
      para.push(lines[i].trim());
      i++;
    }
    blocks.push({ type: "p", children: parseInline(para.join(" ")) });
  }
  return blocks;
}
