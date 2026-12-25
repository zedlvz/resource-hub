"use client";

import * as React from "react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export interface FilterBarProps extends React.ComponentProps<"form"> {
  onFilter?: () => void;
  onReset?: () => void;
  /** External pending state (e.g. from useTransition); otherwise managed internally. */
  pending?: boolean;
  error?: string | null;
  submitLabel?: string;
  resetLabel?: string;
  actionWrapper?: (node: React.ReactNode) => React.ReactNode;
}

function FilterBar({
  className,
  children,
  onFilter,
  onReset,
  pending,
  error,
  submitLabel = "筛选",
  resetLabel = "重置",
  actionWrapper,
  onSubmit,
  ...props
}: FilterBarProps) {
  const [isPending, startTransition] = React.useTransition();
  const busy = pending ?? isPending;

  function handleSubmit(event: React.SubmitEvent<HTMLFormElement>) {
    onSubmit?.(event);
    if (event.defaultPrevented) return;
    if (onFilter) {
      event.preventDefault();
      startTransition(() => onFilter());
    }
  }

  return (
    <div className="flex flex-col gap-2" data-slot="filter-bar-wrapper">
      <form
        data-slot="filter-bar"
        aria-busy={busy || undefined}
        onSubmit={handleSubmit}
        className={cn(
          "flex flex-col gap-3 rounded-md border border-line bg-subtle p-3 md:flex-row md:flex-wrap md:items-end",
          className,
        )}
        {...props}
      >
        <div className="flex flex-1 flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end">
          {children}
        </div>
        <div className="flex w-full items-center gap-2 md:w-auto">
          {actionWrapper ? (
            actionWrapper(
              <>
                <Button type="submit" loading={busy} className="flex-1 md:flex-none">
                  {submitLabel}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  disabled={busy}
                  onClick={onReset}
                  className="flex-1 md:flex-none"
                >
                  {resetLabel}
                </Button>
              </>,
            )
          ) : (
            <>
              <Button type="submit" loading={busy} className="flex-1 md:flex-none">
                {submitLabel}
              </Button>
              <Button
                type="button"
                variant="outline"
                disabled={busy}
                onClick={onReset}
                className="flex-1 md:flex-none"
              >
                {resetLabel}
              </Button>
            </>
          )}
        </div>
      </form>
      {error && (
        <Alert variant="error">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}
    </div>
  );
}

export { FilterBar };
