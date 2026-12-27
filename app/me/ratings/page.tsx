import { redirect } from "next/navigation";

import { requireUser } from "@/lib/api";
import { RatingsClient } from "./RatingsClient";

export default async function MeRatingsPage() {
  const user = await requireUser();
  if (!user) redirect("/login?next=%2Fme%2Fratings");
  return <RatingsClient />;
}
