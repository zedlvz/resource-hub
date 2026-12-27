import { ForgotPasswordForm } from "./ForgotPasswordForm";
import { resolveNextFromSearchParams } from "@/lib/safe-next";

export default async function ForgotPasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string | string[] }>;
}) {
  const { nextPath, nextQuery } = resolveNextFromSearchParams(await searchParams);
  return <ForgotPasswordForm nextPath={nextPath} nextQuery={nextQuery} />;
}
