import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { Slot } from "@radix-ui/react-slot";
import { cn } from "@/lib/utils";

/** DESIGN.md §6: 12px/500, rounded-sm, light tint + deep ink. */
const badgeVariants = cva(
  "inline-flex h-5 w-fit shrink-0 items-center justify-center gap-1 rounded-sm border px-2 text-12 font-medium whitespace-nowrap transition-colors duration-120 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary [&_svg]:size-3 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        default: "border-primary-tint bg-primary-tint text-primary-hover",
        secondary: "border-line bg-subtle text-ink-secondary",
        outline: "border-line bg-surface text-ink",
        accent: "border-accent-tint bg-accent-tint text-accent",
        success: "border-success-tint bg-success-tint text-success",
        warning: "border-warning-tint bg-warning-tint text-warning",
        danger: "border-danger-tint bg-danger-tint text-danger",
        destructive: "border-danger bg-danger text-primary-foreground",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  },
);

type BadgeVariant = NonNullable<VariantProps<typeof badgeVariants>["variant"]>;

/** One-to-one mapping of PROPOSAL.md status enums to Badge variants. */
const STATUS_VARIANTS: Record<string, BadgeVariant> = {
  approved: "success",
  active: "success",
  resolved: "success",
  handled: "success",
  pending: "warning",
  open: "danger",
  rejected: "danger",
  banned: "danger",
  removed: "secondary",
  deleted: "secondary",
  dismissed: "secondary",
  none: "secondary",
  featured: "accent",
  pinned: "accent",
  admin: "default",
  user: "secondary",
};

export function statusVariant(status: string): BadgeVariant {
  return STATUS_VARIANTS[status] ?? "secondary";
}

export interface BadgeProps
  extends React.ComponentProps<"span">, VariantProps<typeof badgeVariants> {
  asChild?: boolean;
}

function Badge({ className, variant = "default", asChild = false, ...props }: BadgeProps) {
  const Comp = asChild ? Slot : "span";
  return (
    <Comp
      data-slot="badge"
      data-variant={variant}
      className={cn(badgeVariants({ variant }), className)}
      {...props}
    />
  );
}

export { Badge, badgeVariants };
