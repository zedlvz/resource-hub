import * as React from "react";
import { cn } from "@/lib/utils";

function Input({ className, type = "text", ...props }: React.ComponentProps<"input">) {
  return (
    <input
      type={type}
      data-slot="input"
      className={cn(
        "h-9 w-full min-w-0 rounded-sm border border-line bg-surface px-3 text-sm text-ink placeholder:text-ink-muted transition-colors duration-120 focus-visible:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-1 focus-visible:ring-offset-canvas disabled:cursor-not-allowed disabled:bg-subtle disabled:text-ink-muted aria-invalid:border-danger aria-invalid:focus-visible:ring-danger",
        className,
      )}
      {...props}
    />
  );
}

function InputError({ className, ...props }: React.ComponentProps<"p">) {
  return (
    <p
      data-slot="input-error"
      role="alert"
      className={cn("mt-1 text-12 text-danger", className)}
      {...props}
    />
  );
}

export { Input, InputError };
