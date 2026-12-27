import { redirect } from "next/navigation";

import { requireUser } from "@/lib/api";
import { ReportsClient } from "./ReportsClient";

export default async function MeReportsPage() {
  const user = await requireUser();
  if (!user) redirect("/login?next=%2Fme%2Freports");
  return <ReportsClient />;
}
