const WINDOW_MS = 60_000;

const pairFailureMap = new Map<string, number[]>();
const pairCodeIssueMap = new Map<string, number[]>();

function prune(list: number[] | undefined, now: number): number[] {
  if (!list) return [];
  return list.filter((ts) => now - ts < WINDOW_MS);
}

export function getClientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first.slice(0, 64);
  }
  return (request.headers.get("x-real-ip") ?? "local").slice(0, 64);
}

/** 小助手配对：按 IP 每分钟最多允许 10 次失败尝试，防爆破 6 位配对码。 */
export function isPairIpBlocked(ip: string): boolean {
  const now = Date.now();
  const list = prune(pairFailureMap.get(ip), now);
  pairFailureMap.set(ip, list);
  return list.length >= 10;
}

export function recordPairFailure(ip: string): void {
  const now = Date.now();
  const list = prune(pairFailureMap.get(ip), now);
  list.push(now);
  pairFailureMap.set(ip, list);
}

export function clearPairFailures(ip: string): void {
  pairFailureMap.delete(ip);
}

/** 生成配对码：按用户每分钟最多 5 次。 */
export function consumePairCodeIssueQuota(userId: string): boolean {
  const now = Date.now();
  const list = prune(pairCodeIssueMap.get(userId), now);
  if (list.length >= 5) {
    pairCodeIssueMap.set(userId, list);
    return false;
  }
  list.push(now);
  pairCodeIssueMap.set(userId, list);
  return true;
}
