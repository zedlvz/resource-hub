import { LoginForm } from "./LoginForm";
import { resolveNextFromSearchParams } from "@/lib/safe-next";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string | string[] }>;
}) {
  const { nextPath, nextQuery } = resolveNextFromSearchParams(await searchParams);
  return <LoginForm nextPath={nextPath} nextQuery={nextQuery} />;
}
