export interface DateDiffResult {
  days: number;
  weeksText: string;
  monthsApprox: number;
  calendarMonths: number;
  workdays: number;
  weekendDays: number;
  error?: string;
}

export function calculateDateDiff(
  startRaw: string,
  endRaw: string,
  extraHolidays: string[],
): DateDiffResult | null {
  if (!startRaw || !endRaw) return null;
  const start = new Date(`${startRaw}T00:00:00`);
  const end = new Date(`${endRaw}T00:00:00`);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return null;

  const sign = end.getTime() >= start.getTime() ? 1 : -1;
  const from = sign === 1 ? start : end;
  const to = sign === 1 ? end : start;
  const msPerDay = 86400000;
  const days = Math.round((to.getTime() - from.getTime()) / msPerDay);

  const holidaySet = new Set(extraHolidays.map((s) => s.trim()).filter(Boolean));
  let workdays = 0;
  let weekendDays = 0;
  const cursor = new Date(from.getTime());
  for (let i = 0; i < days; i++) {
    const dow = cursor.getDay();
    const key = `${cursor.getFullYear()}-${String(cursor.getMonth() + 1).padStart(2, "0")}-${String(cursor.getDate()).padStart(2, "0")}`;
    const isHoliday = holidaySet.has(key);
    if (dow !== 0 && dow !== 6 && !isHoliday) workdays++;
    else if (dow === 0 || dow === 6) weekendDays++;
    cursor.setDate(cursor.getDate() + 1);
  }

  const calendarMonths =
    (to.getFullYear() - from.getFullYear()) * 12 + (to.getMonth() - from.getMonth());
  const adjustedMonths = to.getDate() < from.getDate() ? calendarMonths - 1 : calendarMonths;

  return {
    days: sign * days,
    weeksText: `${Math.floor(days / 7)} 周零 ${days % 7} 天`,
    monthsApprox: Math.round((days / 30.4375) * 100) / 100,
    calendarMonths: sign * adjustedMonths,
    workdays: sign * workdays,
    weekendDays: sign * weekendDays,
  };
}
