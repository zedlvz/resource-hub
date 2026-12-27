import { redirect } from "next/navigation";

import { requireUser } from "@/lib/api";
import { FavoritesClient } from "./FavoritesClient";

export default async function MeFavoritesPage() {
  const user = await requireUser();
  if (!user) redirect("/login?next=%2Fme%2Ffavorites");
  return <FavoritesClient />;
}
