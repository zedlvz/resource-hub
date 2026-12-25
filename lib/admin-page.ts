export type PageSearchParams = Promise<Record<string, string | string[] | undefined>>;

export async function parsePageParams(
  searchParams: PageSearchParams,
): Promise<Record<string, string>> {
  const raw = await searchParams;
  const params: Record<string, string> = {};
  for (const [key, value] of Object.entries(raw)) {
    const first = Array.isArray(value) ? value[0] : value;
    if (first && first.trim()) params[key] = first.trim();
  }
  return params;
}
