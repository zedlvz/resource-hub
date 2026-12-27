import { MeNav } from "@/components/MeNav";
import { requireUser } from "@/lib/api";

export default async function MeLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  // 未登录时由子页面各自的守卫跳转到带精确 next 的 /login，避免 layout 与子页 redirect 竞态
  if (!user) return <>{children}</>;

  return (
    <div className="mx-auto w-full max-w-5xl space-y-6">
      <header className="space-y-3 border-b border-line pb-4">
        <h1 className="display text-xl text-ink">用户中心 · {user.nickname}</h1>
        <MeNav isAdmin={user.role === "admin"} />
      </header>
      {children}
    </div>
  );
}
