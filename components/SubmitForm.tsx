"use client";

import { ChevronDown, ChevronUp } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import { SubmitAutofillBox, type AutofillApplyPayload } from "@/components/SubmitAutofillBox";
import { SubmitReceipt } from "@/components/SubmitReceipt";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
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
import { Textarea } from "@/components/ui/textarea";
import { RESOURCE_TYPE_LABELS } from "@/lib/labels";
import { CATEGORY_TYPE_MAP } from "@/lib/submit-autofill";
import { cn } from "@/lib/utils";
import { PLATFORMS, RESOURCE_TYPES, isSafeUrl, resourceCreateSchema } from "@/lib/validation";

type Option = { id: string; name: string; slug?: string };

type Props = {
  categories: Option[];
  tags: Option[];
};

function Field({
  id,
  label,
  required,
  children,
  className,
}: {
  id: string;
  label: string;
  required?: boolean;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex min-w-0 flex-col gap-1.5", className)}>
      <Label htmlFor={id} className="text-13 text-ink-secondary">
        {label}
        {required ? (
          <span aria-hidden="true" className="text-danger">
            *
          </span>
        ) : null}
      </Label>
      {children}
    </div>
  );
}

export function SubmitForm({ categories, tags }: Props) {
  const [name, setName] = useState("");
  const [tagline, setTagline] = useState("");
  const [description, setDescription] = useState("");
  const [categoryId, setCategoryId] = useState(categories[0]?.id ?? "");
  const [resourceType, setResourceType] = useState<string>(RESOURCE_TYPES[0]);
  const [platforms, setPlatforms] = useState<string[]>(["Web"]);
  const [licenseType, setLicenseType] = useState("");
  const [isOpenSource, setIsOpenSource] = useState(false);
  const [version, setVersion] = useState("");
  const [officialUrl, setOfficialUrl] = useState("");
  const [githubUrl, setGithubUrl] = useState("");
  const [docsUrl, setDocsUrl] = useState("");
  const [downloadUrl, setDownloadUrl] = useState("");
  const [tutorialUrl, setTutorialUrl] = useState("");
  const [iconUrl, setIconUrl] = useState("");
  const [coverUrl, setCoverUrl] = useState("");
  const [tagIds, setTagIds] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [created, setCreated] = useState<{ id: string; status: string } | null>(null);
  const [suspicious, setSuspicious] = useState(false);
  const [loading, setLoading] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const [duplicateWarning, setDuplicateWarning] = useState<string | null>(null);
  const [autofillWarnings, setAutofillWarnings] = useState<string[]>([]);
  const [linkRecognizing, setLinkRecognizing] = useState(false);
  const [needManualUrl, setNeedManualUrl] = useState(false);
  const [linkConfirmed, setLinkConfirmed] = useState(false);

  function toggle(value: string, list: string[], setter: (next: string[]) => void) {
    setter(list.includes(value) ? list.filter((item) => item !== value) : [...list, value]);
  }

  function handleCategoryChange(nextId: string) {
    setCategoryId(nextId);
    const slug = categories.find((c) => c.id === nextId)?.slug;
    if (slug && CATEGORY_TYPE_MAP[slug]) setResourceType(CATEGORY_TYPE_MAP[slug]);
  }

  function applyAutofill(payload: AutofillApplyPayload) {
    const { draft } = payload;
    setName(draft.name);
    setTagline(draft.tagline);
    setDescription(draft.description);
    const matchedCategory =
      categories.find((c) => c.slug && c.slug === draft.categorySlug) ??
      categories.find((c) => c.name === draft.categorySlug);
    if (matchedCategory) setCategoryId(matchedCategory.id);
    setResourceType(draft.resourceType);
    setPlatforms(draft.platforms);
    setLicenseType(draft.licenseType ?? "");
    setIsOpenSource(draft.isOpenSource);
    setVersion(draft.version ?? "");
    setOfficialUrl(draft.officialUrl);
    setGithubUrl(draft.githubUrl ?? "");
    setDuplicateWarning(
      payload.alreadyCollectedName
        ? `该资源疑似已收录（同名条目：「${payload.alreadyCollectedName}」），重复链接提交时会被系统拦截。`
        : null,
    );
    setAutofillWarnings(payload.warnings);
    setError(null);
    setNeedManualUrl(!draft.officialUrl);
    setLinkConfirmed(Boolean(draft.officialUrl));
    if (!draft.officialUrl) setMoreOpen(false);
  }

  async function handleRecognizeMissingLink() {
    const url = officialUrl.trim();
    if (!url || !isSafeUrl(url)) {
      setError("请先填写合法的公网链接（https:// 开头，不能是内网或本机地址）。");
      return;
    }
    setLinkRecognizing(true);
    setError(null);
    try {
      const res = await fetch("/api/submit/autofill", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          cleanName: name.trim() || "未命名资源",
          platformsHint: platforms,
          officialUrlHint: url,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error?.message ?? "读取该链接信息失败，链接已保留，可直接手动核对简介。");
        return;
      }
      applyAutofill({
        ...data,
        draft: { ...data.draft, officialUrl: data.draft.officialUrl || url },
        localSummary: null,
      });
    } catch {
      setError("网络错误，未能读取该链接信息；链接已保留，可直接核对后提交。");
    } finally {
      setLinkRecognizing(false);
    }
  }

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const parsed = resourceCreateSchema.safeParse({
      name,
      tagline,
      description,
      categoryId,
      resourceType,
      platforms,
      licenseType: licenseType || null,
      isOpenSource,
      version: version || null,
      officialUrl,
      githubUrl: githubUrl || null,
      docsUrl: docsUrl || null,
      downloadUrl: downloadUrl || null,
      tutorialUrl: tutorialUrl || null,
      iconUrl: iconUrl || null,
      coverUrl: coverUrl || null,
      tagIds,
    });
    if (!parsed.success) {
      const issue = parsed.error.issues[0];
      const field = String(issue?.path[0] ?? "");
      if (field === "officialUrl") {
        const missingBoxShown = !linkConfirmed || needManualUrl || !officialUrl.trim();
        if (!missingBoxShown) setMoreOpen(true);
        setError(
          `请补充有效的公网收录链接（官网 / 下载页 / GitHub 均可）：${issue?.message ?? "链接不合法"}`,
        );
        window.setTimeout(() => {
          document
            .getElementById(
              missingBoxShown ? "resource-official-url-missing" : "resource-official-url",
            )
            ?.focus();
        }, 60);
        return;
      }
      if (field && ["description", "resourceType", "platforms", "githubUrl"].includes(field)) {
        setMoreOpen(true);
      }
      setError(`${issue?.path.join(".") ?? "表单"}：${issue?.message ?? "输入不合法"}`);
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const response = await fetch("/api/resources", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.data),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data.error?.message ?? "提交失败");
        return;
      }
      setCreated(data.resource);
      setSuspicious(Boolean(data.suspicious));
    } catch {
      setError("网络错误，请重试");
    } finally {
      setLoading(false);
    }
  }

  if (created) {
    return (
      <Card className="p-4 sm:p-6">
        <SubmitReceipt id={created.id} status={created.status} />
        {suspicious ? (
          <Alert variant="warning" className="mt-4">
            <AlertDescription>内容命中可疑关键词，将由管理员人工复核。</AlertDescription>
          </Alert>
        ) : null}
        <div className="mt-5 flex flex-col gap-2 sm:flex-row">
          <Button asChild>
            <Link href="/me/submissions">查看我的提交</Link>
          </Button>
          <Button asChild variant="outline">
            <Link href="/resources">浏览资源列表</Link>
          </Button>
        </div>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <SubmitAutofillBox onApply={applyAutofill} />

      <Card className="p-4 sm:p-6">
        <form onSubmit={onSubmit} className="space-y-6">
          <section className="space-y-4" aria-labelledby="submit-preview">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 id="submit-preview" className="text-base font-semibold text-ink">
                精简预览（确认这 3 项即可）
              </h2>
              <span className="text-12 text-ink-muted">其余信息已自动填好，无需逐项手填</span>
            </div>

            <Field id="resource-name" label="资源名称" required>
              <Input
                id="resource-name"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="拖入文件或链接后自动填写，也可直接输入"
                className="h-10"
              />
            </Field>

            <Field id="resource-tagline" label="一句话简介" required>
              <Input
                id="resource-tagline"
                required
                value={tagline}
                onChange={(e) => setTagline(e.target.value)}
                placeholder="一句话说明它能做什么"
                className="h-10"
              />
            </Field>

            <Field id="resource-category" label="主分类" required>
              <Select value={categoryId || undefined} onValueChange={handleCategoryChange}>
                <SelectTrigger id="resource-category" aria-label="主分类" className="h-10">
                  <SelectValue placeholder="选择主分类" />
                </SelectTrigger>
                <SelectContent>
                  {categories.map((item) => (
                    <SelectItem key={item.id} value={item.id}>
                      {item.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>

            {linkConfirmed && officialUrl ? (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-line bg-surface px-3 py-2 text-12 text-ink-secondary">
                <p className="break-all">
                  <span className="font-medium text-ink">收录链接：</span>
                  {officialUrl}
                  {githubUrl ? `（GitHub：${githubUrl}）` : ""}
                </p>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setLinkConfirmed(false);
                    setNeedManualUrl(true);
                  }}
                >
                  修改链接
                </Button>
              </div>
            ) : (
              <div className="space-y-2 rounded-md border border-primary/40 bg-primary/5 p-3">
                <Field id="resource-official-url-missing" label="公网收录链接（必填）" required>
                  <div className="flex flex-col gap-2 sm:flex-row">
                    <Input
                      id="resource-official-url-missing"
                      type="url"
                      value={officialUrl}
                      onChange={(e) => {
                        setOfficialUrl(e.target.value);
                        setError(null);
                      }}
                      placeholder="https:// 该软件的官网、下载页或 GitHub 地址"
                      className="h-10 flex-1 bg-surface"
                      required
                    />
                    <Button
                      type="button"
                      variant="outline"
                      loading={linkRecognizing}
                      disabled={linkRecognizing}
                      onClick={() => void handleRecognizeMissingLink()}
                      className="h-10 shrink-0 bg-surface"
                    >
                      按链接补全简介
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => {
                        const url = officialUrl.trim();
                        if (!url || !isSafeUrl(url)) {
                          setError(
                            "请先填写合法的公网链接（https:// 开头，不能是内网或本机地址）。",
                          );
                          return;
                        }
                        setOfficialUrl(url);
                        setLinkConfirmed(true);
                        setNeedManualUrl(false);
                        setError(null);
                      }}
                      className="h-10 shrink-0 bg-surface"
                    >
                      确认链接
                    </Button>
                  </div>
                </Field>
                <p className="text-12 text-ink-muted">
                  冷门本地安装包未匹配到公开仓库时需补此链接（本站只收录公网外链）；粘贴链接后可点按钮自动读取简介。
                </p>
              </div>
            )}

            {duplicateWarning ? (
              <Alert variant="warning">
                <AlertDescription>{duplicateWarning}</AlertDescription>
              </Alert>
            ) : null}
            {autofillWarnings.map((w, i) => (
              <Alert key={i} variant="warning">
                <AlertDescription>{w}</AlertDescription>
              </Alert>
            ))}
          </section>

          <div className="border-t border-line pt-4">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setMoreOpen((v) => !v)}
              aria-expanded={moreOpen}
              className="h-10 px-2 text-ink-secondary hover:text-ink"
            >
              {moreOpen ? <ChevronUp aria-hidden="true" /> : <ChevronDown aria-hidden="true" />}
              更多选项（详细介绍、平台、版本授权、其他链接与标签，通常不用改）
            </Button>

            {moreOpen ? (
              <div className="mt-4 space-y-6">
                <Field id="resource-description" label="详细介绍" required>
                  <Textarea
                    id="resource-description"
                    required
                    rows={4}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="适用场景、核心功能、使用限制等"
                  />
                </Field>

                <div className="grid gap-4 sm:grid-cols-2">
                  <Field id="resource-type" label="资源类型" required>
                    <Select value={resourceType} onValueChange={setResourceType}>
                      <SelectTrigger id="resource-type" aria-label="资源类型" className="h-10">
                        <SelectValue placeholder="选择资源类型" />
                      </SelectTrigger>
                      <SelectContent>
                        {RESOURCE_TYPES.map((item) => (
                          <SelectItem key={item} value={item}>
                            {RESOURCE_TYPE_LABELS[item] ?? item}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </Field>
                  <fieldset className="space-y-2">
                    <legend className="text-13 font-medium text-ink-secondary">
                      支持平台 <span className="text-danger">*</span>
                    </legend>
                    <div className="flex flex-wrap gap-x-2 gap-y-1">
                      {PLATFORMS.map((platform) => (
                        <Label
                          key={platform}
                          htmlFor={`platform-${platform}`}
                          className="min-h-10 cursor-pointer gap-1.5 px-1 text-13 font-normal text-ink"
                        >
                          <Checkbox
                            id={`platform-${platform}`}
                            checked={platforms.includes(platform)}
                            onCheckedChange={() => toggle(platform, platforms, setPlatforms)}
                          />
                          {platform}
                        </Label>
                      ))}
                    </div>
                  </fieldset>
                </div>

                <div className="grid gap-4 sm:grid-cols-3">
                  <Field id="resource-license" label="授权类型">
                    <Input
                      id="resource-license"
                      value={licenseType}
                      onChange={(e) => setLicenseType(e.target.value)}
                      placeholder="如 MIT / 商业授权"
                      className="h-10"
                    />
                  </Field>
                  <Field id="resource-version" label="版本号">
                    <Input
                      id="resource-version"
                      value={version}
                      onChange={(e) => setVersion(e.target.value)}
                      placeholder="如 1.2.0"
                      className="h-10"
                    />
                  </Field>
                  <Label
                    htmlFor="resource-opensource"
                    className="mt-auto min-h-10 cursor-pointer gap-2 rounded-sm border border-line bg-surface px-3 text-13 font-normal text-ink"
                  >
                    <Checkbox
                      id="resource-opensource"
                      checked={isOpenSource}
                      onCheckedChange={(checked) => setIsOpenSource(checked === true)}
                    />
                    开源项目
                  </Label>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <Field id="resource-official-url" label="官网链接" required>
                    <Input
                      id="resource-official-url"
                      type="url"
                      value={officialUrl}
                      onChange={(e) => setOfficialUrl(e.target.value)}
                      placeholder="https://"
                      className="h-10"
                    />
                  </Field>
                  <Field id="resource-github-url" label="GitHub 链接">
                    <Input
                      id="resource-github-url"
                      type="url"
                      value={githubUrl}
                      onChange={(e) => setGithubUrl(e.target.value)}
                      placeholder="https://"
                      className="h-10"
                    />
                  </Field>
                  <Field id="resource-docs-url" label="文档链接">
                    <Input
                      id="resource-docs-url"
                      type="url"
                      value={docsUrl}
                      onChange={(e) => setDocsUrl(e.target.value)}
                      placeholder="https://"
                      className="h-10"
                    />
                  </Field>
                  <Field id="resource-download-url" label="下载页链接">
                    <Input
                      id="resource-download-url"
                      type="url"
                      value={downloadUrl}
                      onChange={(e) => setDownloadUrl(e.target.value)}
                      placeholder="https://"
                      className="h-10"
                    />
                  </Field>
                  <Field id="resource-tutorial-url" label="教程链接">
                    <Input
                      id="resource-tutorial-url"
                      type="url"
                      value={tutorialUrl}
                      onChange={(e) => setTutorialUrl(e.target.value)}
                      placeholder="https://"
                      className="h-10"
                    />
                  </Field>
                  <Field id="resource-icon-url" label="图标 URL">
                    <Input
                      id="resource-icon-url"
                      type="url"
                      value={iconUrl}
                      onChange={(e) => setIconUrl(e.target.value)}
                      placeholder="https://"
                      className="h-10"
                    />
                  </Field>
                  <Field id="resource-cover-url" label="封面 URL">
                    <Input
                      id="resource-cover-url"
                      type="url"
                      value={coverUrl}
                      onChange={(e) => setCoverUrl(e.target.value)}
                      placeholder="https://"
                      className="h-10"
                    />
                  </Field>
                </div>

                <fieldset className="space-y-2">
                  <legend className="text-13 font-medium text-ink-secondary">标签</legend>
                  <div className="flex flex-wrap gap-x-2 gap-y-1">
                    {tags.map((tag) => (
                      <Label
                        key={tag.id}
                        htmlFor={`tag-${tag.id}`}
                        className="min-h-10 cursor-pointer gap-1.5 px-1 text-13 font-normal text-ink"
                      >
                        <Checkbox
                          id={`tag-${tag.id}`}
                          checked={tagIds.includes(tag.id)}
                          onCheckedChange={() => toggle(tag.id, tagIds, setTagIds)}
                        />
                        {tag.name}
                      </Label>
                    ))}
                  </div>
                </fieldset>
              </div>
            ) : null}
          </div>

          {error ? (
            <Alert variant="error">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          ) : null}

          <div className="flex flex-col gap-3 border-t border-line pt-5 sm:flex-row sm:items-center">
            <Button type="submit" size="lg" loading={loading} className="w-full sm:w-auto">
              {loading ? "提交中..." : "提交审核"}
            </Button>
            <p className="text-12 text-ink-muted">
              提交后进入待审核队列，审核通过后公开展示；本地文件不会被上传。
            </p>
          </div>
        </form>
      </Card>
    </div>
  );
}
