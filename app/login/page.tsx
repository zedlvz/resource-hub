"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { loginSchema } from "@/lib/validation";

export default function LoginPage() {
  const router = useRouter();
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
        return;
      }
      router.push("/me");
      router.refresh();
    } catch {
      setError("网络错误，请重试");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto w-full max-w-md space-y-6">
      <div className="space-y-1">
        <h1 className="display text-xl text-ink">登录</h1>
        <p className="text-13 text-ink-secondary">登录后可收藏、评分、举报与提交资源。</p>
      </div>
      <Card className="p-4 sm:p-6">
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
              className="h-10 sm:h-9"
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
              className="h-10 sm:h-9"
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
      </Card>
      <nav className="flex items-center justify-between text-13">
        <Link
          href="/register"
          className="inline-flex h-10 min-w-10 items-center justify-center font-medium text-primary hover:text-primary-hover hover:underline"
        >
          注册账号
        </Link>
        <Link
          href="/forgot-password"
          className="inline-flex h-10 min-w-10 items-center justify-center text-primary hover:text-primary-hover hover:underline"
        >
          忘记密码
        </Link>
      </nav>
    </div>
  );
}
