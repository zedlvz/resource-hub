"use client";

import Link from "next/link";
import { useState } from "react";

import { AuthShell, authLinkCls } from "@/components/AuthShell";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { loginSchema } from "@/lib/validation";

export function LoginForm({ nextPath, nextQuery }: { nextPath: string; nextQuery: string }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const parsed = loginSchema.safeParse({ email, password });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "输入不合法");
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.data),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data.error?.message ?? "登录失败");
        setLoading(false);
        return;
      }
      // 整页加载目标（pathname+search+hash），确保会话 Cookie 生效且 hash 锚点原生滚动到位
      window.location.assign(nextPath);
    } catch {
      setError("网络错误，请重试");
      setLoading(false);
    }
  }

  return (
    <AuthShell
      title="登录"
      subtitle="登录后可收藏、评分、举报与提交资源。"
      footer={
        <div className="flex items-center justify-between gap-4">
          <span className="text-ink-secondary">
            没有账号？{" "}
            <Link href={`/register${nextQuery}`} prefetch={false} className={authLinkCls}>
              注册账号
            </Link>
          </span>
          <Link href={`/forgot-password${nextQuery}`} prefetch={false} className={authLinkCls}>
            忘记密码
          </Link>
        </div>
      }
    >
      <form onSubmit={onSubmit} className="space-y-4">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="login-email" className="text-13 text-ink-secondary">
            邮箱或账号
          </Label>
          <Input
            id="login-email"
            type="text"
            required
            autoComplete="username"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            className="h-10"
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="login-password" className="text-13 text-ink-secondary">
            密码
          </Label>
          <Input
            id="login-password"
            type="password"
            required
            autoComplete="current-password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            className="h-10"
          />
        </div>
        {error ? (
          <Alert variant="error">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        ) : null}
        <Button type="submit" loading={loading} className="w-full">
          {loading ? "登录中..." : "登录"}
        </Button>
      </form>
    </AuthShell>
  );
}
