"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";

import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { resetPasswordSchema } from "@/lib/validation";

function ResetPasswordForm() {
  const params = useSearchParams();
  const [token, setToken] = useState(params.get("token") ?? "");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const parsed = resetPasswordSchema.safeParse({ token, password });
    if (!parsed.success) {
      setMessage(parsed.error.issues[0]?.message ?? "输入不合法");
      return;
    }
    setLoading(true);
    try {
      const response = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.data),
      });
      const data = await response.json();
      setMessage(response.ok ? "密码已重置，请重新登录" : (data.error?.message ?? "重置失败"));
    } catch {
      setMessage("网络错误，请重试");
    } finally {
      setLoading(false);
    }
  }

  const success = message === "密码已重置，请重新登录";

  return (
    <div className="mx-auto w-full max-w-md space-y-6">
      <div className="space-y-1">
        <h1 className="display text-xl text-ink">重置密码</h1>
        <p className="text-13 text-ink-secondary">输入重置令牌与新密码，完成后可使用新密码登录。</p>
      </div>
      <Card className="p-4 sm:p-6">
        <form onSubmit={onSubmit} className="space-y-4">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="reset-token" className="text-13 text-ink-secondary">
              重置令牌
            </Label>
            <Input
              id="reset-token"
              type="text"
              required
              value={token}
              onChange={(event) => setToken(event.target.value)}
              className="h-10 sm:h-9"
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="reset-password" className="text-13 text-ink-secondary">
              新密码（至少 8 位）
            </Label>
            <Input
              id="reset-password"
              type="password"
              required
              minLength={8}
              autoComplete="new-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              className="h-10 sm:h-9"
            />
          </div>
          {message ? (
            <Alert variant={success ? "success" : "error"} role={success ? "status" : "alert"}>
              <AlertDescription>{message}</AlertDescription>
            </Alert>
          ) : null}
          <Button type="submit" loading={loading} className="w-full">
            重置
          </Button>
        </form>
      </Card>
      <p className="text-13">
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

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={null}>
      <ResetPasswordForm />
    </Suspense>
  );
}
