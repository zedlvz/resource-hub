"use client";

import Link from "next/link";
import { useState } from "react";

import { AuthShell, authLinkCls } from "@/components/AuthShell";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { forgotPasswordSchema } from "@/lib/validation";

export function ForgotPasswordForm({
  nextPath,
  nextQuery,
}: {
  nextPath: string;
  nextQuery: string;
}) {
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [resetToken, setResetToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const parsed = forgotPasswordSchema.safeParse({ email });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "输入不合法");
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const response = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.data),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data.error?.message ?? "请求失败");
        return;
      }
      setResetToken(data.devResetToken ?? null);
    } catch {
      setError("网络错误，请重试");
    } finally {
      setLoading(false);
    }
  }

  const resetHref = resetToken
    ? `/reset-password?token=${encodeURIComponent(resetToken)}${nextQuery ? `&next=${encodeURIComponent(nextPath)}` : ""}`
    : null;

  return (
    <AuthShell
      title="忘记密码"
      subtitle="输入注册邮箱，获取重置密码链接。"
      footer={
        <div className="flex items-center justify-between gap-4">
          <span className="text-ink-secondary">想起密码了？</span>
          <Link href={`/login${nextQuery}`} prefetch={false} className={authLinkCls}>
            返回登录
          </Link>
        </div>
      }
    >
      <form onSubmit={onSubmit} className="space-y-4">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="forgot-email" className="text-13 text-ink-secondary">
            邮箱
          </Label>
          <Input
            id="forgot-email"
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            className="h-10"
          />
        </div>
        {error ? (
          <Alert variant="error">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        ) : null}
        <Button type="submit" loading={loading} className="w-full">
          {loading ? "提交中..." : "发送重置链接"}
        </Button>
      </form>
      {resetHref ? (
        <Alert variant="success" role="status">
          <AlertDescription>
            开发环境重置链接：
            <Link href={resetHref} className="font-medium underline underline-offset-3">
              点击重置密码
            </Link>
          </AlertDescription>
        </Alert>
      ) : null}
    </AuthShell>
  );
}
