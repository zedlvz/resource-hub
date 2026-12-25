"use client";

import { useState } from "react";

import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { getApiErrorMessage } from "@/lib/api-error-message";
import { PAN_TYPE_LABELS, YUNX_SUPPORTED_PAN_TYPES } from "@/lib/downloads/pan-types";

export type ProviderKind = "ODE" | "SHARE" | "GITHUB" | "DIRECT";

export type AdminSourceItem = {
  id: string;
  resourceId: string | null;
  provider: ProviderKind;
  title: string;
  odeParams?: Record<string, unknown> | null;
  shareUrl: string | null;
  shareCode: string | null;
  panType: string | null;
  hasExtractPassword: boolean;
  fileSizeBytes: number | null;
  autoExtract: boolean;
  autoClean: boolean;
  isGreenSoftware: boolean;
  manualOnly: boolean;
  priority: number;
  enabled: boolean;
  createdAt?: string;
};

const SHARE_PAN_OPTIONS: string[] = [...YUNX_SUPPORTED_PAN_TYPES, "tianyi"];

const HELP_TEXT: Record<ProviderKind, string> = {
  ODE: "ODE 非游戏条目一般只需填 ODE 文章 ID（articleId），小助手领任务时会实时解析直链；游戏或目录内文件建议补充兜底网盘分享链接",
  SHARE:
    "建议填指向单个文件的分享链接（多文件分享首版仅支持按文件名唯一匹配）；天翼云盘会自动设为仅手动复制，网页只展示复制链接",
  GITHUB: "非手动模式下该链接不会通过网页公开接口返回给浏览器，只在本地小助手领任务时由服务端下发",
  DIRECT: "非手动模式下该链接不会通过网页公开接口返回给浏览器，只在本地小助手领任务时由服务端下发",
};

function strOrEmpty(value: unknown): string {
  return value === undefined || value === null ? "" : String(value);
}

function buildInitialState(resourceId: string, initial?: AdminSourceItem | null) {
  const ode = (initial?.odeParams ?? {}) as Record<string, unknown>;
  const p = initial?.provider ?? "DIRECT";
  const pan = initial?.panType ?? "";
  return {
    resourceId,
    title: initial?.title ?? "",
    provider: p,
    sharePanType:
      pan === "tianyi" || (YUNX_SUPPORTED_PAN_TYPES as readonly string[]).includes(pan)
        ? pan
        : "quark",
    shareUrl: initial?.shareUrl || "",
    shareCode: initial?.shareCode ?? "",
    articleId: strOrEmpty(ode.articleId),
    coID: strOrEmpty(ode.coID),
    filePath: strOrEmpty(ode.filePath),
    fileName: strOrEmpty(ode.fileName),
    route: ode.route === 1 ? ("1" as const) : ("0" as const),
    bodyType: strOrEmpty(ode.bodyType ?? ode.type),
    fallbackShareUrl: strOrEmpty(ode.shareUrl) || (p === "ODE" ? (initial?.shareUrl ?? "") : ""),
    fallbackShareCode: strOrEmpty(ode.shareCode) || (p === "ODE" ? (initial?.shareCode ?? "") : ""),
    odePanType: strOrEmpty(ode.panType) || (p === "ODE" ? pan : ""),
    extractPassword: "",
    clearExtractPassword: false,
    fileSizeBytes:
      initial?.fileSizeBytes !== null && initial?.fileSizeBytes !== undefined
        ? String(initial.fileSizeBytes)
        : "",
    autoExtract: initial?.autoExtract ?? true,
    autoClean: initial?.autoClean ?? true,
    isGreenSoftware: initial?.isGreenSoftware ?? false,
    manualOnly: initial?.manualOnly ?? false,
    priority: String(initial?.priority ?? 0),
    enabled: initial?.enabled ?? true,
  };
}

type FormState = ReturnType<typeof buildInitialState>;

type Props = {
  resourceId: string;
  initial?: AdminSourceItem | null;
  onSaved: () => void;
  onCancel: () => void;
};

export function ResourceSourceFormFields({ resourceId, initial, onSaved, onCancel }: Props) {
  const [form, setForm] = useState<FormState>(() => buildInitialState(resourceId, initial));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const update = <K extends keyof FormState>(key: K, value: FormState[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const isShare = form.provider === "SHARE";
  const isOde = form.provider === "ODE";
  const isDirectLike = form.provider === "GITHUB" || form.provider === "DIRECT";
  const isTianyi = isShare && form.sharePanType === "tianyi";
  const effectiveManualOnly = isTianyi ? true : form.manualOnly;

  function handleProviderChange(next: ProviderKind) {
    setForm((prev) => {
      if (next === "GITHUB") return { ...prev, provider: next, manualOnly: false };
      if (next === "DIRECT") return { ...prev, provider: next, manualOnly: false };
      if (next === "SHARE") return { ...prev, provider: next };
      return { ...prev, provider: next };
    });
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    const title = form.title.trim();
    if (!title) {
      setError("请填写线路标题");
      return;
    }
    if (!/^-?\d+$/.test(form.priority.trim())) {
      setError("优先级需为整数");
      return;
    }
    const priority = Number(form.priority.trim());
    if (!Number.isInteger(priority) || priority < -100000 || priority > 100000) {
      setError("优先级需为 -100000 到 100000 之间的整数");
      return;
    }

    let fileSizeBytes: number | null = null;
    if (form.fileSizeBytes.trim()) {
      const rawSize = form.fileSizeBytes.trim();
      if (!/^\d+$/.test(rawSize) || Number(rawSize) <= 0) {
        setError("文件大小需填写正整数（字节），不知道可留空");
        return;
      }
      fileSizeBytes = Number(rawSize);
    }

    const body: Record<string, unknown> = {
      resourceId: form.resourceId,
      provider: form.provider,
      title,
      autoExtract: form.autoExtract,
      autoClean: form.autoClean,
      isGreenSoftware: form.isGreenSoftware,
      manualOnly: effectiveManualOnly,
      priority,
      enabled: form.enabled,
      fileSizeBytes,
    };

    if (isOde) {
      const odeParams: Record<string, unknown> = {};
      const articleId = form.articleId.trim();
      if (articleId) {
        odeParams.articleId = /^\d+$/.test(articleId) ? Number(articleId) : articleId;
      }
      if (form.coID.trim()) odeParams.coID = form.coID.trim();
      if (form.filePath.trim()) odeParams.filePath = form.filePath.trim();
      if (form.fileName.trim()) odeParams.fileName = form.fileName.trim();
      odeParams.route = form.route === "1" ? 1 : 0;
      if (form.bodyType.trim()) odeParams.bodyType = form.bodyType.trim();

      const fallbackUrl = form.fallbackShareUrl.trim();
      const fallbackCode = form.fallbackShareCode.trim();
      const odePan = form.odePanType.trim();
      if (fallbackUrl) odeParams.shareUrl = fallbackUrl;
      if (fallbackCode) odeParams.shareCode = fallbackCode;
      if (odePan) odeParams.panType = odePan;
      const prevOdePath = (initial?.odeParams as Record<string, unknown> | undefined)?.path;
      if (typeof prevOdePath === "string" && prevOdePath.trim()) odeParams.path = prevOdePath;

      body.odeParams = odeParams;
      body.shareUrl = fallbackUrl || null;
      body.shareCode = fallbackCode || null;
      body.panType = odePan || null;
    } else if (isShare) {
      body.panType = form.sharePanType;
      body.shareUrl = form.shareUrl.trim();
      body.shareCode = form.shareCode.trim();
      body.odeParams = null;
    } else if (isDirectLike) {
      body.panType = form.provider === "GITHUB" ? "github" : "direct";
      body.shareUrl = form.shareUrl.trim();
      body.odeParams = null;
    }

    if (form.clearExtractPassword) {
      body.extractPassword = null;
    } else if (form.extractPassword.trim()) {
      body.extractPassword = form.extractPassword.trim();
    }

    setBusy(true);
    try {
      const url = initial
        ? `/api/admin/download-sources/${initial.id}`
        : "/api/admin/download-sources";
      const res = await fetch(url, {
        method: initial ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        setError(getApiErrorMessage(data, `保存失败（HTTP ${res.status}）`));
        return;
      }
      onSaved();
    } catch {
      setError("网络错误，保存失败");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-4 rounded-md border border-line bg-subtle/40 p-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-sm font-semibold text-ink">
          {initial ? `编辑线路：${initial.title}` : "新增下载线路"}
        </h3>
        <span className="text-12 text-ink-muted">{form.enabled ? "提交后启用" : "提交后停用"}</span>
      </div>

      {error ? (
        <Alert variant="error" onClose={() => setError(null)}>
          <AlertDescription className="whitespace-pre-wrap break-words">{error}</AlertDescription>
        </Alert>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5 sm:col-span-2">
          <Label htmlFor="ds-title">线路标题（必填，≤200 字）</Label>
          <Input
            id="ds-title"
            required
            maxLength={200}
            value={form.title}
            onChange={(e) => update("title", e.target.value)}
            placeholder="例如：夸克网盘线路 / GitHub Release"
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="ds-provider">Provider 来源类型</Label>
          <Select
            value={form.provider}
            onValueChange={(v) => handleProviderChange(v as ProviderKind)}
          >
            <SelectTrigger id="ds-provider" aria-label="Provider 来源类型">
              <SelectValue placeholder="选择类型" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ODE">ODE</SelectItem>
              <SelectItem value="SHARE">SHARE</SelectItem>
              <SelectItem value="GITHUB">GITHUB</SelectItem>
              <SelectItem value="DIRECT">DIRECT</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="ds-priority">优先级（越大越靠前，默认 0）</Label>
          <Input
            id="ds-priority"
            type="number"
            value={form.priority}
            onChange={(e) => update("priority", e.target.value)}
          />
        </div>
      </div>

      {isOde ? (
        <div className="space-y-4 border-t border-line pt-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="ODE 文章 ID（articleId，非游戏一般只需这项）" htmlFor="ode-articleId">
              <Input
                id="ode-articleId"
                value={form.articleId}
                onChange={(e) => update("articleId", e.target.value)}
                placeholder="纯数字会自动转为数字类型"
              />
            </Field>
            <Field label="coID（可选）" htmlFor="ode-coID">
              <Input
                id="ode-coID"
                value={form.coID}
                onChange={(e) => update("coID", e.target.value)}
              />
            </Field>
            <Field label="filePath（可选）" htmlFor="ode-filePath">
              <Input
                id="ode-filePath"
                value={form.filePath}
                onChange={(e) => update("filePath", e.target.value)}
              />
            </Field>
            <Field label="fileName（可选）" htmlFor="ode-fileName">
              <Input
                id="ode-fileName"
                value={form.fileName}
                onChange={(e) => update("fileName", e.target.value)}
              />
            </Field>
            <Field label="route（0 或 1）" htmlFor="ode-route">
              <Select value={form.route} onValueChange={(v) => update("route", v as "0" | "1")}>
                <SelectTrigger id="ode-route">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="0">0</SelectItem>
                  <SelectItem value="1">1</SelectItem>
                </SelectContent>
              </Select>
            </Field>
            <Field label="bodyType（可空，游戏填 game）" htmlFor="ode-bodyType">
              <Input
                id="ode-bodyType"
                value={form.bodyType}
                onChange={(e) => update("bodyType", e.target.value)}
                placeholder="game"
              />
            </Field>
          </div>
          <div className="rounded-md border border-line bg-surface p-3 space-y-3">
            <p className="text-12 font-medium text-ink">
              兜底网盘分享（可选，主解析失败或手动模式时使用）
            </p>
            <div className="grid gap-3 sm:grid-cols-3">
              <Field label="兜底 panType" htmlFor="ode-panType">
                <select
                  id="ode-panType"
                  value={form.odePanType}
                  onChange={(e) => update("odePanType", e.target.value)}
                  className="h-9 w-full rounded-sm border border-line bg-surface px-2 text-sm text-ink"
                >
                  <option value="">不指定</option>
                  {YUNX_SUPPORTED_PAN_TYPES.map((pt) => (
                    <option key={pt} value={pt}>
                      {PAN_TYPE_LABELS[pt] ?? pt}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="兜底分享链接 URL" htmlFor="ode-shareUrl">
                <Input
                  id="ode-shareUrl"
                  value={form.fallbackShareUrl}
                  onChange={(e) => update("fallbackShareUrl", e.target.value)}
                  placeholder="https://..."
                />
              </Field>
              <Field label="兜底提取码" htmlFor="ode-shareCode">
                <Input
                  id="ode-shareCode"
                  value={form.fallbackShareCode}
                  onChange={(e) => update("fallbackShareCode", e.target.value)}
                />
              </Field>
            </div>
          </div>
        </div>
      ) : null}

      {isShare ? (
        <div className="grid gap-4 sm:grid-cols-2 border-t border-line pt-4">
          <Field label="网盘类型 panType" htmlFor="share-panType">
            <Select value={form.sharePanType} onValueChange={(v) => update("sharePanType", v)}>
              <SelectTrigger id="share-panType">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {SHARE_PAN_OPTIONS.map((pt) => (
                  <SelectItem key={pt} value={pt}>
                    {PAN_TYPE_LABELS[pt] ?? pt}（{pt}）
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
          <Field label="提取码 shareCode（可空）" htmlFor="share-code">
            <Input
              id="share-code"
              value={form.shareCode}
              onChange={(e) => update("shareCode", e.target.value)}
            />
          </Field>
          <div className="sm:col-span-2">
            <Field label="分享链接 shareUrl（http/https）" htmlFor="share-url">
              <Input
                id="share-url"
                required
                value={form.shareUrl}
                onChange={(e) => update("shareUrl", e.target.value)}
                placeholder="https://pan.quark.cn/s/..."
              />
            </Field>
          </div>
          {isTianyi ? (
            <p className="text-12 text-warning sm:col-span-2">
              天翼云盘强制仅手动复制下载，无法通过小助手自动下载。
            </p>
          ) : null}
        </div>
      ) : null}

      {isDirectLike ? (
        <div className="border-t border-line pt-4">
          <Field label="直链 / Release 下载地址（http/https）" htmlFor="direct-url">
            <Input
              id="direct-url"
              required
              value={form.shareUrl}
              onChange={(e) => update("shareUrl", e.target.value)}
              placeholder="https://example.com/file.zip"
            />
          </Field>
        </div>
      ) : null}

      <p className="text-12 leading-5 text-ink-secondary">{HELP_TEXT[form.provider]}</p>

      <div className="space-y-4 border-t border-line pt-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="解压密码 extractPassword（可空）" htmlFor="ds-extractPassword">
            <Input
              id="ds-extractPassword"
              type="password"
              autoComplete="new-password"
              value={form.extractPassword}
              disabled={form.clearExtractPassword}
              onChange={(e) => update("extractPassword", e.target.value)}
              placeholder={
                initial?.hasExtractPassword
                  ? "已加密保存密码，留空表示不修改"
                  : "可选，留空表示无密码"
              }
            />
          </Field>
          <Field label="文件大小（字节，可空，不知道可留空）" htmlFor="ds-fileSize">
            <Input
              id="ds-fileSize"
              type="number"
              min={1}
              step={1}
              value={form.fileSizeBytes}
              onChange={(e) => update("fileSizeBytes", e.target.value)}
              placeholder="后续小助手下载时会回填总大小"
            />
          </Field>
        </div>
        {initial?.hasExtractPassword ? (
          <div className="flex items-center gap-2">
            <Checkbox
              id="ds-clearPassword"
              checked={form.clearExtractPassword}
              onCheckedChange={(checked) => update("clearExtractPassword", checked === true)}
            />
            <Label
              htmlFor="ds-clearPassword"
              className="cursor-pointer font-normal text-ink-secondary"
            >
              清除已存密码（提交时传 null）
            </Label>
          </div>
        ) : null}

        <div className="flex flex-wrap gap-x-6 gap-y-3">
          <Switch
            label="自动解压"
            checked={form.autoExtract}
            onChange={(v) => update("autoExtract", v)}
          />
          <Switch
            label="解压成功后删除压缩包"
            checked={form.autoClean}
            onChange={(v) => update("autoClean", v)}
          />
          <Switch
            label="绿色免安装软件"
            checked={form.isGreenSoftware}
            onChange={(v) => update("isGreenSoftware", v)}
          />
          <Switch
            label={isTianyi ? "仅手动复制（天翼强制）" : "仅展示链接手动复制下载"}
            checked={effectiveManualOnly}
            disabled={isTianyi}
            onChange={(v) => update("manualOnly", v)}
          />
          <Switch
            label="启用该线路"
            checked={form.enabled}
            onChange={(v) => update("enabled", v)}
          />
        </div>
        <p className="text-12 leading-5 text-ink-secondary">
          绿色免安装软件：开 = 解压后定位主程序可直接运行；关 =
          解压后标记待安装，用户在网页点「开始安装」拉起安装器。
        </p>
      </div>

      <div className="flex flex-wrap justify-end gap-2 border-t border-line pt-4">
        <Button type="button" variant="outline" disabled={busy} onClick={onCancel}>
          取消
        </Button>
        <Button type="submit" loading={busy} disabled={busy}>
          {initial ? "保存修改" : "新增线路"}
        </Button>
      </div>
    </form>
  );
}

function Field({
  label,
  htmlFor,
  children,
}: {
  label: string;
  htmlFor: string;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={htmlFor} className="text-12 text-ink-secondary">
        {label}
      </Label>
      {children}
    </div>
  );
}
