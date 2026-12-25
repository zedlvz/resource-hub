"use client";

import { Alert, AlertAction, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";

export default function AdminError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <Alert variant="error">
      <AlertTitle>加载后台数据失败</AlertTitle>
      <AlertDescription>{error.message || "网络错误，请重试"}</AlertDescription>
      <AlertAction>
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="h-10 px-3 sm:h-8"
          onClick={reset}
        >
          重试
        </Button>
      </AlertAction>
    </Alert>
  );
}
