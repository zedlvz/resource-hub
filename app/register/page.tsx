import { RegisterForm } from "./RegisterForm";
import { resolveNextFromSearchParams } from "@/lib/safe-next";

export default async function RegisterPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string | string[] }>;
}) {
  const { nextQuery } = resolveNextFromSearchParams(await searchParams);
  return <RegisterForm nextQuery={nextQuery} />;
}
