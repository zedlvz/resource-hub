/** RFC 4180 CSV 解析与序列化（处理引号、逗号、CRLF/LF 与字段内换行）。 */

export function parseCsv(text: string): string[][] {
  const src = text.replace(/^﻿/, "");
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let inQuotes = false;
  let i = 0;
  while (i < src.length) {
    const ch = src[i];
    if (inQuotes) {
      if (ch === '"') {
        if (src[i + 1] === '"') {
          field += '"';
          i += 2;
          continue;
        }
        inQuotes = false;
        i++;
        continue;
      }
      field += ch;
      i++;
      continue;
    }
    if (ch === '"' && field === "") {
      inQuotes = true;
      i++;
      continue;
    }
    if (ch === ",") {
      row.push(field);
      field = "";
      i++;
      continue;
    }
    if (ch === "\r" && src[i + 1] === "\n") {
      row.push(field);
      rows.push(row);
      row = [];
      field = "";
      i += 2;
      continue;
    }
    if (ch === "\n" || ch === "\r") {
      row.push(field);
      rows.push(row);
      row = [];
      field = "";
      i++;
      continue;
    }
    field += ch;
    i++;
  }
  if (field !== "" || row.length > 0) {
    row.push(field);
    rows.push(row);
  }
  return rows.filter((r) => !(r.length === 1 && r[0] === ""));
}

function escapeCsvCell(value: unknown): string {
  if (value === null || value === undefined) return "";
  const raw = typeof value === "object" ? JSON.stringify(value) : String(value);
  if (/[",\r\n]/.test(raw)) return `"${raw.replace(/"/g, '""')}"`;
  return raw;
}

export function stringifyCsv(rows: unknown[][]): string {
  return rows.map((r) => r.map(escapeCsvCell).join(",")).join("\r\n");
}

export function jsonToCsv(input: string): string {
  const data: unknown = JSON.parse(input);
  const arr = Array.isArray(data) ? data : [data];
  if (arr.length === 0) return "";
  const columns: string[] = [];
  const flatRows: Record<string, unknown>[] = arr.map((item): Record<string, unknown> => {
    if (item !== null && typeof item === "object" && !Array.isArray(item)) {
      const obj = item as Record<string, unknown>;
      for (const key of Object.keys(obj)) {
        if (!columns.includes(key)) columns.push(key);
      }
      return obj;
    }
    const obj = { value: item };
    if (!columns.includes("value")) columns.push("value");
    return obj;
  });
  const matrix: unknown[][] = [columns];
  for (const row of flatRows) {
    matrix.push(columns.map((col) => row[col]));
  }
  return stringifyCsv(matrix);
}

export function csvToJson(csvText: string, pretty = true): string {
  const rows = parseCsv(csvText);
  if (rows.length === 0) return "[]";
  const headers = rows[0].map((h, idx) => h.trim() || `column_${idx + 1}`);
  const items = rows.slice(1).map((row) => {
    const obj: Record<string, unknown> = {};
    headers.forEach((key, idx) => {
      const cell = row[idx] ?? "";
      if (cell === "true") obj[key] = true;
      else if (cell === "false") obj[key] = false;
      else if (
        cell !== "" &&
        /^-?\d+(\.\d+)?$/.test(cell.trim()) &&
        String(Number(cell)) === cell.trim()
      ) {
        obj[key] = Number(cell);
      } else {
        obj[key] = cell;
      }
    });
    return obj;
  });
  return JSON.stringify(items, null, pretty ? 2 : 0);
}
