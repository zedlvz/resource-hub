/** 基于浏览器 DOMParser 的 XML 校验与缩进格式化（客户端专用）。 */

function serializeNode(node: Node, indent: string, minify: boolean, out: string[]): void {
  if (node.nodeType === Node.TEXT_NODE || node.nodeType === Node.CDATA_SECTION_NODE) {
    const text = minify ? (node.nodeValue ?? "").trim() : (node.nodeValue ?? "").trim();
    if (text)
      out.push(indent + (node.nodeType === Node.CDATA_SECTION_NODE ? `<![CDATA[${text}]]>` : text));
    return;
  }
  if (node.nodeType === Node.COMMENT_NODE) {
    out.push(`${indent}<!--${node.nodeValue ?? ""}-->`);
    return;
  }
  if (node.nodeType === Node.PROCESSING_INSTRUCTION_NODE) {
    out.push(`${indent}<?${node.nodeName} ${node.nodeValue ?? ""}?>`.replace(/\s\?>/, "?>"));
    return;
  }
  if (node.nodeType !== Node.ELEMENT_NODE) return;

  const el = node as Element;
  const attrs = Array.from(el.attributes)
    .map(
      (a) =>
        ` ${a.name}="${(a.value ?? "").replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;")}"`,
    )
    .join("");
  const children = Array.from(el.childNodes).filter(
    (child) =>
      child.nodeType !== Node.TEXT_NODE ||
      (minify ? (child.nodeValue ?? "").trim() !== "" : (child.nodeValue ?? "").trim() !== ""),
  );

  if (children.length === 0) {
    out.push(`${indent}<${el.tagName}${attrs}/>`);
    return;
  }

  if (children.length === 1 && children[0].nodeType === Node.TEXT_NODE) {
    const text = (children[0].nodeValue ?? "").trim();
    out.push(`${indent}<${el.tagName}${attrs}>${escapeXmlText(text)}</${el.tagName}>`);
    return;
  }

  out.push(`${indent}<${el.tagName}${attrs}>`);
  for (const child of children) serializeNode(child, minify ? "" : indent + "  ", minify, out);
  out.push(`${indent}</${el.tagName}>`);
}

function escapeXmlText(text: string): string {
  return text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

export function formatXml(input: string, minify = false): { output: string; error: string } {
  const trimmed = input.trim();
  if (!trimmed) return { output: "", error: "" };
  try {
    const doc = new DOMParser().parseFromString(trimmed, "application/xml");
    const parserError = doc.querySelector("parsererror");
    if (parserError) {
      return {
        output: "",
        error: (parserError.textContent || "XML 语法错误").replace(/\s+/g, " ").slice(0, 200),
      };
    }
    const decl = trimmed.startsWith("<?xml") ? '<?xml version="1.0" encoding="UTF-8"?>\n' : "";
    const out: string[] = [];
    for (const child of Array.from(doc.childNodes)) {
      if (child.nodeType === Node.TEXT_NODE && (child.nodeValue ?? "").trim() === "") continue;
      serializeNode(child, "", minify, out);
    }
    return { output: decl + out.join(minify ? "" : "\n"), error: "" };
  } catch (err) {
    return { output: "", error: err instanceof Error ? err.message : "XML 解析失败" };
  }
}
