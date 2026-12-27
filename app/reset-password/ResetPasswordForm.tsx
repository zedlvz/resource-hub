"use client";

import Link from "next/link";
import { useState } from "react";

import { AuthShell, authLinkCls } from "@/components/AuthShell";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { resetPasswordSchema } from "@/lib/validation";

export function ResetPasswordForm({
  initialToken,
  nextQuery,
}: {
  initialToken: string;
  nextQuery: string;
}) {
  const [token, setToken] = useState(initialToken);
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
    <AuthShell
      title="重置密码"
      subtitle="输入重置令牌与新密码，完成后可使用新密码登录。"
      footer={
        <div className="flex items-center justify-between gap-4">
          <span className="text-ink-secondary">已设置新密码？</span>
          <Link href={`/login${nextQuery}`} prefetch={false} className={authLinkCls}>
            去登录
          </Link>
        </div>
      }
    >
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
            className="h-10"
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
            className="h-10"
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
    </AuthShell>
  );
}
