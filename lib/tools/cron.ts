/** 标准 5 段 Cron（分 时 日 月 周）解析与未来触发时间计算。 */

export interface CronField {
  values: number[];
  raw: string;
}

export interface CronResult {
  fields: CronField[];
  summary: string;
  nextRuns: Date[];
  warning?: string;
  error?: string;
}

const RANGES = [
  { name: "分钟", min: 0, max: 59, unit: "分" },
  { name: "小时", min: 0, max: 23, unit: "点" },
  { name: "日期", min: 1, max: 31, unit: "日" },
  { name: "月份", min: 1, max: 12, unit: "月" },
  { name: "星期", min: 0, max: 7, unit: "" },
] as const;

const WEEK_NAMES = ["周日", "周一", "周二", "周三", "周四", "周五", "周六"];

function parseField(raw: string, index: number): CronField {
  const { min, max, name } = RANGES[index];
  const set = new Set<number>();
  const parts = raw.split(",");
  for (const part of parts) {
    if (!part) throw new Error(`${name}字段包含空段`);
    const [base, stepStr] = part.split("/");
    const step = stepStr !== undefined ? Number(stepStr) : 1;
    if (!Number.isInteger(step) || step <= 0) throw new Error(`${name}步长必须是正整数：${part}`);
    let start: number;
    let end: number;
    if (base === "*" || base === "?") {
      start = min;
      end = max;
    } else if (base.includes("-")) {
      const [a, b] = base.split("-").map(Number);
      start = a;
      end = b;
    } else {
      start = Number(base);
      end = stepStr !== undefined ? max : start;
    }
    if (
      !Number.isInteger(start) ||
      !Number.isInteger(end) ||
      start < min ||
      end > max ||
      start > end
    ) {
      throw new Error(`${name}数值超出范围（${min}-${max}）：${part}`);
    }
    for (let v = start; v <= end; v += step) set.add(v === 7 && index === 4 ? 0 : v);
  }
  return { values: Array.from(set).sort((a, b) => a - b), raw };
}

function describeField(field: CronField, index: number): string {
  const { min, max, name } = RANGES[index];
  const vals = field.values;
  if (index === 4) {
    if (vals.length === 7) return "每天（星期）";
    return vals.map((v) => WEEK_NAMES[v]).join("、");
  }
  if (vals.length === max - min + 1) return `每${name}`;
  if (vals.length <= 6) return vals.join("、") + RANGES[index].unit;
  // 检测等差
  const diff = vals[1] - vals[0];
  if (vals.every((v, i) => i === 0 || v - vals[i - 1] === diff)) {
    return `每隔 ${diff} ${RANGES[index].name === "分钟" ? "分钟" : RANGES[index].name === "小时" ? "小时" : RANGES[index].name}`;
  }
  return `指定 ${vals.length} 个${name}值`;
}

export function parseCron(expression: string, fromDate: Date = new Date()): CronResult {
  const trimmed = expression.trim().replace(/\s+/g, " ");
  if (!trimmed)
    return {
      fields: [],
      summary: "",
      nextRuns: [],
      error: "请输入 5 段 Cron 表达式，例如 */15 9-18 * * 1-5",
    };
  const parts = trimmed.split(" ");
  if (parts.length !== 5) {
    return {
      fields: [],
      summary: "",
      nextRuns: [],
      error: `标准 Cron 需要 5 段（分 时 日 月 周），当前为 ${parts.length} 段。`,
    };
  }
  try {
    const fields = parts.map((p, idx) => parseField(p, idx));
    const [minF, hourF, dayF, monthF, weekF] = fields;
    const summary = `${describeField(minF, 0)} · ${describeField(hourF, 1)} · ${describeField(monthF, 3)} · 日期：${describeField(dayF, 2)} · 星期：${describeField(weekF, 4)}`;
    const dayWildcard = dayF.raw === "*" || dayF.raw === "?";
    const weekWildcard = weekF.raw === "*" || weekF.raw === "?";
    const warning =
      !dayWildcard && !weekWildcard
        ? "注意：日期与星期同时指定时，按标准 Cron 的 OR（满足其一即触发）规则计算。"
        : undefined;

    const nextRuns: Date[] = [];
    const cursor = new Date(fromDate.getTime());
    cursor.setSeconds(0, 0);
    cursor.setMinutes(cursor.getMinutes() + 1);
    const limitMs = cursor.getTime() + 366 * 5 * 24 * 60 * 60 * 1000;

    while (nextRuns.length < 5 && cursor.getTime() < limitMs) {
      const month = cursor.getMonth() + 1;
      if (!monthF.values.includes(month)) {
        cursor.setMonth(cursor.getMonth() + 1, 1);
        cursor.setHours(0, 0, 0, 0);
        continue;
      }
      const domHit = dayF.values.includes(cursor.getDate());
      const dowHit = weekF.values.includes(cursor.getDay());
      const dayMatch = dayWildcard
        ? weekWildcard || dowHit
        : weekWildcard
          ? domHit
          : domHit || dowHit;
      if (!dayMatch) {
        cursor.setDate(cursor.getDate() + 1);
        cursor.setHours(0, 0, 0, 0);
        continue;
      }
      if (!hourF.values.includes(cursor.getHours())) {
        cursor.setHours(cursor.getHours() + 1, 0, 0, 0);
        continue;
      }
      if (!minF.values.includes(cursor.getMinutes())) {
        cursor.setMinutes(cursor.getMinutes() + 1, 0, 0);
        continue;
      }
      nextRuns.push(new Date(cursor.getTime()));
      cursor.setMinutes(cursor.getMinutes() + 1, 0, 0);
    }
    return { fields, summary, nextRuns, warning };
  } catch (err) {
    return {
      fields: [],
      summary: "",
      nextRuns: [],
      error: err instanceof Error ? err.message : "Cron 解析失败",
    };
  }
}
