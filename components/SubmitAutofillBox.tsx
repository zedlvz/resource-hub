"use client";

import { FileUp, Loader2, Link2, UploadCloud } from "lucide-react";
import { useRef, useState } from "react";

import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  parseLocalFile,
  sanitizePlainText,
  type AutofillDraftPayload,
  type AutofillMatchSource,
} from "@/lib/submit-autofill";
import { cn } from "@/lib/utils";

export interface AutofillApplyPayload {
  draft: AutofillDraftPayload;
  matchSource: AutofillMatchSource;
  warnings: string[];
  alreadyCollectedName: string | null;
  localSummary: string | null;
}

type Props = {
  onApply: (payload: AutofillApplyPayload) => void;
};

const TEXT_FILE_RE = /\.(json|md|markdown|yaml|yml|toml|txt)$/i;

function deriveNameFromUrl(rawUrl: string): string {
  try {
    const u = new URL(rawUrl);
    const parts = u.pathname.split("/").filter(Boolean);
    if (u.hostname.toLowerCase() === "github.com" && parts.length >= 2) return parts[1];
    if (parts.length >= 1 && u.hostname.split(".")[0].length < 12) return parts[parts.length - 1];
    return u.hostname.replace(/^www\./, "").split(".")[0];
  } catch {
    return "未命名资源";
  }
}

export function SubmitAutofillBox({ onApply }: Props) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [urlInput, setUrlInput] = useState("");
  const [dragging, setDragging] = useState(false);
  const [loading, setLoading] = useState(false);
  const [statusText, setStatusText] = useState<string | null>(null);
  const [localSummary, setLocalSummary] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function requestAutofill(body: Record<string, unknown>, summary: string | null) {
    setLoading(true);
    setError(null);
    setStatusText("正在读取公开仓库 / 官网信息并推断分类…");
    try {
      const res = await fetch("/api/submit/autofill", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error?.message ?? "自动识别失败，请稍后重试");
        setStatusText(null);
        return;
      }
      onApply({ ...data, localSummary: summary });
      const label =
        data.matchSource === "github"
          ? "已匹配 GitHub 公开仓库并自动填好表单"
          : data.matchSource === "website"
            ? "已读取官网公开信息并自动填好表单"
            : "已根据本地文件名完成本地预填";
      setStatusText(`${label}，确认下方 3 项即可提交。`);
    } catch {
      setError("网络错误，无法完成自动识别；你也可以直接在下方手动填写。");
      setStatusText(null);
    } finally {
      setLoading(false);
    }
  }

  async function handleFile(file: File) {
    // 文本类小配置只在浏览器本地读取前 64KB，文件内容绝不发往服务器
    let textSample: string | undefined;
    if (TEXT_FILE_RE.test(file.name) && file.size <= 2 * 1024 * 1024) {
      try {
        textSample = await file.slice(0, 65_536).text();
      } catch {
        textSample = undefined;
      }
    }
    const local = parseLocalFile(file.name, textSample);
    const summary = `${local.summaryText} · 文件内容未上传`;
    setLocalSummary(summary);
    // 拖入文件时以文件本身为准，避免输入框残留的旧链接覆盖本地解析出的名称与分类
    setUrlInput("");
    await requestAutofill(
      {
        cleanName: local.cleanName,
        platformsHint: local.platformsHint,
        categoryHint: local.categoryHint,
        taglineHint: local.taglineHint,
        versionHint: local.versionHint,
        licenseHint: local.licenseHint,
        officialUrlHint: null,
        fromLocalFile: true,
      },
      summary,
    );
  }

  async function handleUrlRecognize() {
    const trimmed = urlInput.trim();
    if (!trimmed) {
      setError("请先粘贴一个 GitHub 或官网链接，或拖入本地文件。");
      return;
    }
    if (!/^https?:\/\//i.test(trimmed)) {
      setError("链接需以 http:// 或 https:// 开头。");
      return;
    }
    setLocalSummary(null);
    await requestAutofill(
      {
        cleanName: sanitizePlainText(deriveNameFromUrl(trimmed), 60) || "未命名资源",
        platformsHint: [],
        officialUrlHint: trimmed,
      },
      null,
    );
  }

  return (
    <section aria-labelledby="autofill-drop-title" className="space-y-3">
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget as Node)) setDragging(false);
        }}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          if (loading) return;
          const file = e.dataTransfer.files?.[0];
          if (file) void handleFile(file);
        }}
        className={cn(
          "rounded-lg border-2 border-dashed bg-surface p-5 text-center transition-colors",
          dragging ? "border-primary bg-primary/5" : "border-line-strong",
        )}
      >
        <input
          ref={fileInputRef}
          type="file"
          className="hidden"
          data-testid="autofill-file-input"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file && !loading) void handleFile(file);
            e.target.value = "";
          }}
        />
        <UploadCloud aria-hidden="true" className="mx-auto h-9 w-9 text-primary" />
        <h2 id="autofill-drop-title" className="mt-2 text-base font-semibold text-ink">
          {loading ? "正在自动识别…" : "把安装包 / 压缩包拖到这里，自动识别类别"}
        </h2>
        <p className="mt-1 text-13 text-ink-secondary">
          支持 .exe / .msi / .dmg / .zip / .crx / .json / SKILL.md
          等；文件只在你的浏览器本地解析，不上传服务器。
        </p>
        <div className="mt-4 flex flex-col items-center justify-center gap-2 sm:flex-row">
          <Button
            type="button"
            variant="outline"
            disabled={loading}
            onClick={() => fileInputRef.current?.click()}
            className="h-10"
          >
            {loading ? (
              <Loader2 aria-hidden="true" className="animate-spin" />
            ) : (
              <FileUp aria-hidden="true" />
            )}
            {loading ? "识别中…" : "从资源管理器选择文件"}
          </Button>
          <span className="text-12 text-ink-muted">
            文件不会作为安装包被收录，最终仍收录公网链接
          </span>
        </div>

        <div className="mt-4 flex flex-col gap-2 border-t border-line pt-4 text-left sm:flex-row">
          <Input
            type="url"
            value={urlInput}
            onChange={(e) => setUrlInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !loading) {
                e.preventDefault();
                void handleUrlRecognize();
              }
            }}
            placeholder="也可直接粘贴 GitHub 或官网链接，如 https://github.com/..."
            aria-label="自动识别链接"
            className="h-10 flex-1"
            disabled={loading}
          />
          <Button
            type="button"
            variant="secondary"
            disabled={loading}
            onClick={() => void handleUrlRecognize()}
            className="h-10 shrink-0"
          >
            <Link2 aria-hidden="true" />
            识别链接
          </Button>
        </div>
      </div>

      {localSummary ? <p className="text-12 text-ink-muted">{localSummary}</p> : null}
      {statusText && !error ? (
        <Alert variant="success">
          <AlertDescription>{statusText}</AlertDescription>
        </Alert>
      ) : null}
      {error ? (
        <Alert variant="error">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      ) : null}
    </section>
  );
}
