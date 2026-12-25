import { Alert, AlertDescription } from "@/components/ui/alert";

export type ListResponse<T> = {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
};

export function buildAdminHref(
  pathname: string,
  params: Record<string, string | undefined>,
  page: number,
): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value) search.set(key, value);
  }
  search.set("page", String(page));
  return `${pathname}?${search.toString()}`;
}

export function formatDate(value: string | Date | null | undefined): string {
  if (!value) return "—";
  const date = typeof value === "string" ? new Date(value) : value;
  return Number.isNaN(date.getTime()) ? "—" : date.toLocaleString("zh-CN", { hour12: false });
}

export async function apiRequest(
  method: string,
  url: string,
  body?: unknown,
): Promise<{ ok: boolean; message?: string }> {
  try {
    const response = await fetch(url, {
      method,
      headers: body !== undefined ? { "Content-Type": "application/json" } : undefined,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      return { ok: false, message: data?.error?.message ?? `操作失败（HTTP ${response.status}）` };
    }
    return { ok: true };
  } catch {
    return { ok: false, message: "网络错误，请重试" };
  }
}

export function Notice({ notice }: { notice: { type: "success" | "error"; text: string } | null }) {
  if (!notice) return null;
  return (
    <Alert variant={notice.type === "error" ? "error" : "success"} role="status" className="py-2.5">
      <AlertDescription className="font-medium">{notice.text}</AlertDescription>
    </Alert>
  );
}
