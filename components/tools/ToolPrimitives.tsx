"use client";

import { useState, type ReactNode } from "react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function ToolSelect<T extends string>({
  label,
  value,
  onChange,
  options,
  className,
}: {
  label?: string;
  value: T;
  onChange: (value: T) => void;
  options: { value: T; label: string }[];
  className?: string;
}) {
  return (
    <label className={cn("flex items-center gap-1.5 text-13 text-ink-secondary", className)}>
      {label ? <span>{label}</span> : null}
      <select
        value={value}
        onChange={(e) => onChange(e.target.value as T)}
        className="h-8 rounded-sm border border-line bg-surface px-2 text-13 text-ink"
      >
        {options.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>
    </label>
  );
}

export function CopyButton({
  text,
  label = "复制",
  className,
}: {
  text: string;
  label?: string;
  className?: string;
}) {
  const [copied, setCopied] = useState(false);
  return (
    <Button
      type="button"
      size="sm"
      variant="outline"
      className={className}
      disabled={!text}
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
          setCopied(true);
          setTimeout(() => setCopied(false), 1500);
        } catch {
          setCopied(false);
        }
      }}
    >
      {copied ? "已复制" : label}
    </Button>
  );
}

export function OutputBox({
  value,
  error,
  placeholder = "结果将在此显示…",
  className,
  mono = true,
  children,
}: {
  value?: string;
  error?: string;
  placeholder?: string;
  className?: string;
  mono?: boolean;
  children?: ReactNode;
}) {
  return (
    <div className={cn("space-y-1.5", className)}>
      <div
        className={cn(
          "min-h-[140px] whitespace-pre-wrap break-all rounded-md border border-line bg-surface p-3 text-13",
          mono && "font-mono",
          error ? "border-danger text-danger" : "text-ink",
        )}
      >
        {error
          ? error
          : (children ?? (value || <span className="text-ink-muted">{placeholder}</span>))}
      </div>
    </div>
  );
}

export function ErrorNote({ message }: { message: string }) {
  if (!message) return null;
  return (
    <p
      role="alert"
      className="rounded-md border border-danger/50 bg-surface px-3 py-2 text-13 text-danger"
    >
      {message}
    </p>
  );
}

export const fieldInputClass =
  "h-9 rounded-sm border border-line bg-surface px-2.5 text-13 text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary";
