import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const tagVariants = cva(
  "inline-flex h-6 w-fit shrink-0 items-center gap-1 rounded-sm border px-2 text-12 font-medium transition-colors duration-120 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-1 focus-visible:ring-offset-canvas [&_svg]:size-3 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        primary: "border-transparent bg-primary-tint text-primary-hover",
        neutral: "border-line bg-subtle text-ink-secondary",
      },
      interactive: {
        true: "cursor-pointer hover:border-line-strong hover:bg-primary-tint hover:text-primary-hover active:bg-primary-tint",
        false: "",
      },
      active: {
        true: "border-primary bg-primary-tint text-primary-hover",
        false: "",
      },
    },
    defaultVariants: {
      variant: "primary",
      interactive: false,
      active: false,
    },
  },
);

export interface TagProps extends React.ComponentProps<"span">, VariantProps<typeof tagVariants> {
  asChild?: boolean;
}

function Tag({ className, variant, interactive, active, asChild = false, ...props }: TagProps) {
  const Comp = asChild ? Slot : "span";
  return (
    <Comp
      data-slot="tag"
      data-active={active || undefined}
      className={cn(tagVariants({ variant, interactive, active }), className)}
      {...props}
    />
  );
}

export { Tag, tagVariants };
