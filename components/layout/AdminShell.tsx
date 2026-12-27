import Link from "next/link";
import { LogoutButton } from "@/components/LogoutButton";
import { AdminNav } from "@/components/layout/AdminNav";
import { Button } from "@/components/ui/button";

interface AdminShellProps {
  nickname: string;
  children: React.ReactNode;
}

export function AdminShell({ nickname, children }: AdminShellProps) {
  return (
    <div data-admin-shell="" className="flex min-h-screen flex-col bg-[#0a0d12] text-ink">
      <header className="sticky top-0 z-20 border-b border-white/10 bg-[#0e1217]">
        <div className="mx-auto flex max-w-[1280px] flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
          <div className="flex items-center gap-2 text-ink">
            <span aria-hidden="true" className="h-5 w-0.5 bg-primary" />
            <span className="text-base font-semibold">资源收录站 · 审核后台</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="hidden text-13 text-ink-secondary sm:inline">{nickname}</span>
            <Button asChild variant="ghost" size="sm" className="h-10 sm:h-8">
              <Link href="/">返回前台</Link>
            </Button>
            <LogoutButton />
          </div>
        </div>
      </header>
      <div className="mx-auto flex w-full max-w-[1280px] flex-1 flex-col gap-6 px-4 py-6 sm:px-6 lg:flex-row lg:px-8">
        <AdminNav />
        <main className="min-w-0 flex-1">{children}</main>
      </div>
    </div>
  );
}
