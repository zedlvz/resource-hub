"use client";

import Link from "next/link";
import { useState } from "react";

import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { registerSchema } from "@/lib/validation";

export default function RegisterPage() {
  const [email, setEmail] = useState("");
  const [nickname, setNickname] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [registered, setRegistered] = useState(false);
  const [verifyToken, setVerifyToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const parsed = registerSchema.safeParse({ email, nickname, password });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "输入不合法");
      return;
    }
    setLoading(true);
    setError(null);
    setRegistered(false);
    try {
      const response = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.data),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data.error?.message ?? "注册失败");
        return;
      }
      setRegistered(true);
      setVerifyToken(data.devVerifyToken ?? null);
    } catch {
      setError("网络错误，请重试");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto w-full max-w-md space-y-6">
      <div className="space-y-1">
        <h1 className="display text-xl text-ink">注册</h1>
        <p className="text-13 text-ink-secondary">注册账号后可提交资源、收藏、评分与举报。</p>
      </div>
      <Card className="p-4 sm:p-6">
        <form onSubmit={onSubmit} className="space-y-4">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="register-email" className="text-13 text-ink-secondary">
              邮箱
            </Label>
            <Input
              id="register-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              className="h-10 sm:h-9"
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="register-nickname" className="text-13 text-ink-secondary">
              昵称
            </Label>
            <Input
              id="register-nickname"
              type="text"
              required
              autoComplete="nickname"
              value={nickname}
              onChange={(event) => setNickname(event.target.value)}
              className="h-10 sm:h-9"
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="register-password" className="text-13 text-ink-secondary">
              密码（至少 8 位）
            </Label>
            <Input
              id="register-password"
              type="password"
              required
              minLength={8}
              autoComplete="new-password"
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
            {loading ? "提交中..." : "注册"}
          </Button>
        </form>
      </Card>
      {registered ? (
        <Alert variant="success" role="status">
          <AlertDescription>
            注册成功，验证邮件已发送至您的邮箱，请查收完成验证
            {verifyToken ? (
              <>
                。开发环境验证链接：
                <Link
                  href={`/verify-email?token=${encodeURIComponent(verifyToken)}`}
                  className="font-medium underline underline-offset-3"
                >
                  点击验证邮箱
                </Link>
              </>
            ) : null}
          </AlertDescription>
        </Alert>
      ) : null}
      <p className="flex flex-wrap items-center gap-1 text-13 text-ink-secondary">
        已有账号？
        <Link
          href="/login"
          className="inline-flex h-10 min-w-10 items-center justify-center font-medium text-primary hover:text-primary-hover hover:underline"
        >
          去登录
        </Link>
      </p>
    </div>
  );
}
