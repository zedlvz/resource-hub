"use client";

import Link from "next/link";
import { useState } from "react";

import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { forgotPasswordSchema } from "@/lib/validation";

export default function ForgotPasswordPage() {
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

  return (
    <div className="mx-auto w-full max-w-md space-y-6">
      <div className="space-y-1">
        <h1 className="display text-xl text-ink">忘记密码</h1>
        <p className="text-13 text-ink-secondary">输入注册邮箱，获取重置密码链接。</p>
      </div>
      <Card className="p-4 sm:p-6">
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
              className="h-10 sm:h-9"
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
      </Card>
      {resetToken ? (
        <Alert variant="success" role="status">
          <AlertDescription>
            开发环境重置链接：
            <Link
              href={`/reset-password?token=${encodeURIComponent(resetToken)}`}
              className="font-medium underline underline-offset-3"
            >
              点击重置密码
            </Link>
          </AlertDescription>
        </Alert>
      ) : null}
      <p className="text-13">
        <Link
          href="/login"
          className="inline-flex h-10 min-w-10 items-center justify-center font-medium text-primary hover:text-primary-hover hover:underline"
        >
          返回登录
        </Link>
      </p>
    </div>
  );
}
