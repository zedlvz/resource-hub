import { redirect } from "next/navigation";

import { LogoutButton } from "@/components/LogoutButton";
import { MeNav } from "@/components/MeNav";
import { requireUser } from "@/lib/api";

export default async function MeLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  if (!user) redirect("/login");

  return (
    <div className="mx-auto w-full max-w-4xl space-y-6">
      <header className="space-y-3 border-b border-line pb-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="display text-xl text-ink">用户中心 · {user.nickname}</h1>
          <LogoutButton />
        </div>
        <MeNav />
      </header>
      {children}
    </div>
  );
}
