import { redirect } from "next/navigation";
import { AdminShell } from "@/components/layout/AdminShell";
import { requireUser } from "@/lib/api";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  if (!user) redirect("/login?next=%2Fadmin");
  if (user.role !== "admin") redirect("/403");

  return <AdminShell nickname={user.nickname}>{children}</AdminShell>;
}
