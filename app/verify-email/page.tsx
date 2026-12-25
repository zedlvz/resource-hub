"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";

import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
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
    <div className="mx-auto w-full max-w-md space-y-6">
      <div className="space-y-1">
        <h1 className="display text-xl text-ink">邮箱验证</h1>
        <p className="text-13 text-ink-secondary">
          输入验证令牌完成邮箱验证，验证后可正常使用账号。
        </p>
      </div>
      <Card className="p-4 sm:p-6">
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
              className="h-10 sm:h-9"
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
      </Card>
      <p className="text-13">
        <Link
          href="/me"
          className="inline-flex h-10 min-w-10 items-center justify-center font-medium text-primary hover:text-primary-hover hover:underline"
        >
          返回用户中心
        </Link>
      </p>
    </div>
  );
}

export default function VerifyEmailPage() {
  return (
    <Suspense fallback={null}>
      <VerifyEmailForm />
    </Suspense>
  );
}
