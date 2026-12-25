export type DiffLineType = "equal" | "added" | "removed";

export interface DiffLine {
  type: DiffLineType;
  text: string;
}

/**
 * 行级 Diff：先剥离首尾公共行缩小矩阵，再对中间段做 LCS 动态规划；
 * 超过规模阈值时退化为「删除中段 + 新增中段」，避免浏览器卡死。
 */
export function diffLines(before: string, after: string): DiffLine[] {
  const a = before === "" ? [] : before.split(/\r?\n/);
  const b = after === "" ? [] : after.split(/\r?\n/);

  let start = 0;
  while (start < a.length && start < b.length && a[start] === b[start]) start++;
  let endA = a.length;
  let endB = b.length;
  while (endA > start && endB > start && a[endA - 1] === b[endB - 1]) {
    endA--;
    endB--;
  }

  const prefix: DiffLine[] = a.slice(0, start).map((text) => ({ type: "equal", text }));
  const suffix: DiffLine[] = a.slice(endA).map((text) => ({ type: "equal", text }));
  const midA = a.slice(start, endA);
  const midB = b.slice(start, endB);

  if (midA.length === 0 && midB.length === 0) return [...prefix, ...suffix];
  if (midA.length * midB.length > 1_000_000 || midA.length > 4000 || midB.length > 4000) {
    return [
      ...prefix,
      ...midA.map((text) => ({ type: "removed" as const, text })),
      ...midB.map((text) => ({ type: "added" as const, text })),
      ...suffix,
    ];
  }

  const m = midA.length;
  const n = midB.length;
  const dp: Uint32Array[] = Array.from({ length: m + 1 }, () => new Uint32Array(n + 1));
  for (let i = m - 1; i >= 0; i--) {
    for (let j = n - 1; j >= 0; j--) {
      dp[i][j] = midA[i] === midB[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
    }
  }

  const middle: DiffLine[] = [];
  let i = 0;
  let j = 0;
  while (i < m && j < n) {
    if (midA[i] === midB[j]) {
      middle.push({ type: "equal", text: midA[i] });
      i++;
      j++;
    } else if (dp[i + 1][j] >= dp[i][j + 1]) {
      middle.push({ type: "removed", text: midA[i] });
      i++;
    } else {
      middle.push({ type: "added", text: midB[j] });
      j++;
    }
  }
  while (i < m) middle.push({ type: "removed", text: midA[i++] });
  while (j < n) middle.push({ type: "added", text: midB[j++] });

  return [...prefix, ...middle, ...suffix];
}

export function formatJsonSafe(raw: string): string {
  try {
    return JSON.stringify(JSON.parse(raw), null, 2);
  } catch {
    return raw;
  }
}
