"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";

import { AuthShell, authLinkCls } from "@/components/AuthShell";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { verifyEmailSchema } from "@/lib/validation";

function VerifyEmailForm() {
  const params = useSearchParams();
  const [token, setToken] = useState(params.get("token") ?? "");
  const [result, setResult] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const parsed = verifyEmailSchema.safeParse({ token });
    if (!parsed.success) {
      setResult("令牌无效");
      return;
    }
    setLoading(true);
    try {
      const response = await fetch("/api/auth/verify-email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.data),
      });
      const data = await response.json();
      setResult(response.ok ? "邮箱验证成功" : (data.error?.message ?? "验证失败"));
    } catch {
      setResult("网络错误，请重试");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    const initial = params.get("token");
    if (initial) {
      void fetch("/api/auth/verify-email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token: initial }),
      })
        .then(async (response) => {
          const data = await response.json();
          setResult(response.ok ? "邮箱验证成功" : (data.error?.message ?? "验证失败"));
        })
        .catch(() => setResult("网络错误，请重试"));
    }
  }, [params]);

  const success = result === "邮箱验证成功";

  return (
    <AuthShell
      title="邮箱验证"
      subtitle="输入验证令牌完成邮箱验证，验证后可正常使用账号。"
      footer={
        <div className="flex items-center justify-between gap-4">
          <span className="text-ink-secondary">已完成验证？</span>
          <Link href="/login" className={authLinkCls}>
            前往登录
          </Link>
        </div>
      }
    >
      <form onSubmit={onSubmit} className="space-y-4">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="verify-token" className="text-13 text-ink-secondary">
            验证令牌
          </Label>
          <Input
            id="verify-token"
            type="text"
            required
            value={token}
            onChange={(event) => setToken(event.target.value)}
            className="h-10"
          />
        </div>
        {result ? (
          <Alert variant={success ? "success" : "error"} role={success ? "status" : "alert"}>
            <AlertDescription>{result}</AlertDescription>
          </Alert>
        ) : null}
        <Button type="submit" loading={loading} className="w-full">
          验证
        </Button>
      </form>
    </AuthShell>
  );
}

export default function VerifyEmailPage() {
  return (
    <Suspense fallback={null}>
      <VerifyEmailForm />
    </Suspense>
  );
}
