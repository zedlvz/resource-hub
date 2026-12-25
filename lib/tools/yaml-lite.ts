/**
 * 零依赖 YAML 常用子集解析与序列化：
 * 支持缩进映射、`- ` 列表、行内 `{ }` / `[ ]`、单双引号、注释、| / > 简单块标量。
 * 不支持锚点/别名（& / *）、合并键（<<:）、自定义标签（!）与复杂多行键，遇到时明确报错。
 */

export interface YamlError {
  message: string;
}

type Line = { indent: number; text: string; raw: string };

function stripComment(line: string): string {
  let inSingle = false;
  let inDouble = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === "'" && !inDouble) inSingle = !inSingle;
    else if (ch === '"' && !inSingle && line[i - 1] !== "\\") inDouble = !inDouble;
    else if (ch === "#" && !inSingle && !inDouble && (i === 0 || /\s/.test(line[i - 1]))) {
      return line.slice(0, i).trimEnd();
    }
  }
  return line.trimEnd();
}

function splitTopLevel(text: string, separator: string): string[] {
  const parts: string[] = [];
  let depth = 0;
  let inSingle = false;
  let inDouble = false;
  let current = "";
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (ch === "'" && !inDouble) inSingle = !inSingle;
    else if (ch === '"' && !inSingle && text[i - 1] !== "\\") inDouble = !inDouble;
    else if (!inSingle && !inDouble) {
      if (ch === "[" || ch === "{") depth++;
      if (ch === "]" || ch === "}") depth--;
      if (ch === separator && depth === 0) {
        parts.push(current.trim());
        current = "";
        continue;
      }
    }
    current += ch;
  }
  if (current.trim() !== "") parts.push(current.trim());
  return parts;
}

function findColon(text: string): number {
  let depth = 0;
  let inSingle = false;
  let inDouble = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (ch === "'" && !inDouble) inSingle = !inSingle;
    else if (ch === '"' && !inSingle && text[i - 1] !== "\\") inDouble = !inDouble;
    else if (!inSingle && !inDouble) {
      if (ch === "[" || ch === "{") depth++;
      else if (ch === "]" || ch === "}") depth--;
      else if (ch === ":" && depth === 0 && (i === text.length - 1 || /\s/.test(text[i + 1])))
        return i;
    }
  }
  return -1;
}

function parseScalar(raw: string): unknown {
  const s = raw.trim();
  if (s === "" || s === "~" || s.toLowerCase() === "null") return null;
  if (s === "true" || s === "True") return true;
  if (s === "false" || s === "False") return false;
  if (/^-?(0|[1-9]\d*)(\.\d+)?([eE][+-]?\d+)?$/.test(s)) return Number(s);
  if (s.startsWith('"') && s.endsWith('"')) {
    try {
      return JSON.parse(s);
    } catch {
      return s.slice(1, -1);
    }
  }
  if (s.startsWith("'") && s.endsWith("'")) return s.slice(1, -1).replace(/''/g, "'");
  if (s.startsWith("[") && s.endsWith("]")) {
    const inner = s.slice(1, -1).trim();
    return inner === "" ? [] : splitTopLevel(inner, ",").map(parseScalar);
  }
  if (s.startsWith("{") && s.endsWith("}")) {
    const inner = s.slice(1, -1).trim();
    const obj: Record<string, unknown> = {};
    if (!inner) return obj;
    for (const pair of splitTopLevel(inner, ",")) {
      const idx = findColon(pair) !== -1 ? findColon(pair) : pair.indexOf(":");
      if (idx === -1) throw new Error(`行内映射缺少冒号：${pair}`);
      const key = String(parseScalar(pair.slice(0, idx).trim()));
      obj[key] = parseScalar(pair.slice(idx + 1));
    }
    return obj;
  }
  if (s.startsWith("&") || s.startsWith("*") || s.startsWith("!")) {
    throw new Error(`暂不支持 YAML 锚点、别名或自定义标签：${s.slice(0, 24)}`);
  }
  return s;
}

export function parseYaml(input: string): unknown {
  const lines: Line[] = [];
  for (const rawLine of input.replace(/\t/g, "  ").split(/\r?\n/)) {
    const cleaned = stripComment(rawLine);
    if (cleaned.trim() === "" || cleaned.trim() === "---" || cleaned.trim() === "...") continue;
    const indent = cleaned.length - cleaned.trimStart().length;
    const text = cleaned.trim();
    if (text.startsWith("%") || text.includes("<<:")) {
      throw new Error(`暂不支持 YAML 指令或合并键：${text.slice(0, 30)}`);
    }
    lines.push({ indent, text, raw: rawLine });
  }
  if (lines.length === 0) return null;

  let pos = 0;

  function parseBlockScalar(indent: number, folded: boolean): string {
    const collected: string[] = [];
    while (pos < lines.length && lines[pos].indent > indent) {
      collected.push(lines[pos].text);
      pos++;
    }
    return collected.join(folded ? " " : "\n");
  }

  function parseNode(indent: number): unknown {
    if (pos >= lines.length) return null;
    const first = lines[pos];
    const isList = first.text === "-" || first.text.startsWith("- ");
    if (isList) {
      const list: unknown[] = [];
      while (pos < lines.length && lines[pos].indent === indent) {
        const cur = lines[pos];
        if (!(cur.text === "-" || cur.text.startsWith("- "))) break;
        const rest = cur.text.slice(1).trim();
        pos++;
        if (!rest) {
          list.push(
            pos < lines.length && lines[pos].indent > indent ? parseNode(lines[pos].indent) : null,
          );
        } else {
          const colon = findColon(rest);
          if (colon !== -1 && !rest.startsWith("{") && !rest.startsWith("[")) {
            const obj: Record<string, unknown> = {};
            const key = String(parseScalar(rest.slice(0, colon)));
            const val = rest.slice(colon + 1).trim();
            obj[key] =
              val === ""
                ? pos < lines.length && lines[pos].indent > indent + 1
                  ? parseNode(lines[pos].indent)
                  : null
                : val === "|" || val === ">"
                  ? parseBlockScalar(indent, val === ">")
                  : parseScalar(val);
            // 同一列表项后续缩进键并入当前对象
            if (pos < lines.length && lines[pos].indent > indent) {
              const extra = parseNode(lines[pos].indent);
              if (extra && typeof extra === "object" && !Array.isArray(extra)) {
                Object.assign(obj, extra);
              }
            }
            list.push(obj);
          } else {
            list.push(parseScalar(rest));
            if (pos < lines.length && lines[pos].indent > indent) {
              throw new Error(`无法解析嵌套列表项附近内容：${lines[pos].text}`);
            }
          }
        }
      }
      return list;
    }

    const obj: Record<string, unknown> = {};
    while (pos < lines.length && lines[pos].indent === indent) {
      const cur = lines[pos];
      if (cur.text === "-" || cur.text.startsWith("- ")) break;
      const colon = findColon(cur.text);
      if (colon === -1) {
        if (pos === 0 && lines.length === 1) {
          pos++;
          return parseScalar(cur.text);
        }
        throw new Error(`第 ${pos + 1} 个有效行缺少键值冒号：${cur.text.slice(0, 40)}`);
      }
      const keyRaw = cur.text.slice(0, colon).trim();
      const key = String(parseScalar(keyRaw));
      const val = cur.text.slice(colon + 1).trim();
      pos++;
      if (val === "|" || val === ">") {
        obj[key] = parseBlockScalar(indent, val === ">");
      } else if (val !== "") {
        obj[key] = parseScalar(val);
      } else if (pos < lines.length && lines[pos].indent > indent) {
        obj[key] = parseNode(lines[pos].indent);
      } else if (
        pos < lines.length &&
        lines[pos].indent === indent &&
        (lines[pos].text === "-" || lines[pos].text.startsWith("- "))
      ) {
        obj[key] = parseNode(indent);
      } else {
        obj[key] = null;
      }
    }
    return obj;
  }

  const result = parseNode(lines[0].indent);
  if (pos < lines.length) {
    throw new Error(`存在未闭合或缩进不一致的内容：${lines[pos].text.slice(0, 40)}`);
  }
  return result;
}

function needsQuotes(value: string): boolean {
  if (value === "" || /^\s|\s$/.test(value)) return true;
  if (/^(null|~|true|false|yes|no|on|off)$/i.test(value)) return true;
  if (/^[-+]?\d/.test(value) && !Number.isNaN(Number(value))) return true;
  return /[:#,{}\[\]&*?!|>'"%@`\-]/.test(value);
}

function formatScalar(value: unknown): string {
  if (value === null || value === undefined) return "null";
  if (typeof value === "number" || typeof value === "boolean") return String(value);
  const s = String(value);
  if (s.includes("\n")) return JSON.stringify(s);
  if (needsQuotes(s)) return JSON.stringify(s);
  return s;
}

export function toYaml(value: unknown, indent = 0): string {
  const pad = "  ".repeat(indent);
  if (value === null || typeof value !== "object") return `${pad}${formatScalar(value)}`;
  if (Array.isArray(value)) {
    if (value.length === 0) return `${pad}[]`;
    return value
      .map((item) => {
        if (
          item !== null &&
          typeof item === "object" &&
          !(Array.isArray(item) && item.length === 0)
        ) {
          const nested = toYaml(item, indent + 1);
          const lines = nested.split("\n");
          const first = lines[0].trimStart();
          const rest = lines.slice(1);
          return `${pad}- ${first}${rest.length ? "\n" + rest.join("\n") : ""}`;
        }
        if (Array.isArray(item) && item.length === 0) return `${pad}- []`;
        return `${pad}- ${formatScalar(item)}`;
      })
      .join("\n");
  }
  const entries = Object.entries(value as Record<string, unknown>);
  if (entries.length === 0) return `${pad}{}`;
  return entries
    .map(([key, val]) => {
      const k = needsQuotes(key) ? JSON.stringify(key) : key;
      if (val !== null && typeof val === "object") {
        if (
          (Array.isArray(val) && val.length === 0) ||
          (!Array.isArray(val) && Object.keys(val).length === 0)
        ) {
          return `${pad}${k}: ${Array.isArray(val) ? "[]" : "{}"}`;
        }
        return `${pad}${k}:\n${toYaml(val, indent + 1)}`;
      }
      return `${pad}${k}: ${formatScalar(val)}`;
    })
    .join("\n");
}

export function yamlToJson(yamlText: string): string {
  return JSON.stringify(parseYaml(yamlText), null, 2);
}

export function jsonToYaml(jsonText: string): string {
  return toYaml(JSON.parse(jsonText)) + "\n";
}
