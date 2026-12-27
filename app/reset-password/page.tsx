import { ResetPasswordForm } from "./ResetPasswordForm";
import { resolveNextFromSearchParams } from "@/lib/safe-next";

export default async function ResetPasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string | string[]; next?: string | string[] }>;
}) {
  const sp = await searchParams;
  const rawToken = Array.isArray(sp.token) ? sp.token[0] : sp.token;
  const { nextQuery } = resolveNextFromSearchParams(sp);
  return <ResetPasswordForm initialToken={rawToken ?? ""} nextQuery={nextQuery} />;
}
