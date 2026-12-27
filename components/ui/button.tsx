import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { Slot } from "@radix-ui/react-slot";
import { Loader } from "@/components/ui/loader";
import { ButtonPathLight } from "@/components/ui/ButtonPathLight";
import { extractNodeText } from "@/lib/react-text";
import { cn } from "@/lib/utils";

/** DESIGN.md §6: 5 variants / 3 sizes (sm 32px, md 36px, lg 40px).
 *  Default is lg so every primary action meets the 40px minimum in §4. */
const buttonVariants = cva(
  "micro-press relative inline-flex shrink-0 items-center justify-center gap-2 overflow-hidden whitespace-nowrap rounded-sm border text-sm font-medium transition-colors duration-120 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-canvas disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg]:size-4",
  {
    variants: {
      variant: {
        default:
          "border-primary bg-primary text-primary-foreground hover:bg-primary-hover active:bg-primary-active",
        secondary:
          "border-line bg-subtle text-ink hover:border-line-strong hover:bg-surface active:border-line-strong active:bg-surface",
        outline:
          "border-line bg-surface text-ink hover:border-line-strong hover:bg-subtle active:border-line-strong active:bg-surface",
        ghost:
          "border-transparent bg-transparent text-ink-secondary hover:bg-subtle hover:text-ink active:bg-subtle active:text-ink",
        destructive:
          "border-danger bg-danger text-primary-foreground hover:opacity-90 active:opacity-80",
      },
      size: {
        sm: "h-8 px-3 text-13",
        md: "h-9 px-3.5",
        lg: "h-10 px-4",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "lg",
    },
  },
);

export interface ButtonProps
  extends React.ComponentProps<"button">, VariantProps<typeof buttonVariants> {
  asChild?: boolean;
  /** Keeps the label visible and shows a spinner while the action is in flight. */
  loading?: boolean;
}

function Button({
  className,
  variant = "default",
  size = "lg",
  asChild = false,
  loading = false,
  disabled,
  children,
  ...props
}: ButtonProps) {
  const Comp = asChild ? Slot : "button";
  const isDisabled = disabled || loading;
  const hasText = extractNodeText(children).trim().length > 0;

  if (asChild) {
    const child = React.Children.only(children) as React.ReactElement<{
      children?: React.ReactNode;
    }>;
    return (
      <Comp
        data-slot="button"
        data-variant={variant}
        data-size={size}
        className={cn(buttonVariants({ variant, size }), className)}
        {...props}
      >
        {React.cloneElement(
          child,
          undefined,
          <>
            <span
              data-button-light-text=""
              className="relative z-10 inline-flex items-center justify-center gap-2"
            >
              {child.props.children}
            </span>
            {hasText ? <ButtonPathLight /> : null}
          </>,
        )}
      </Comp>
    );
  }

  return (
    <Comp
      data-slot="button"
      data-variant={variant}
      data-size={size}
      data-loading={loading || undefined}
      aria-busy={loading || undefined}
      disabled={isDisabled}
      className={cn(buttonVariants({ variant, size }), className)}
      {...props}
    >
      {loading && (
        <Loader
          className="relative z-10 shrink-0"
          style={
            variant === "default" || variant === "destructive"
              ? ({ "--ll-color": "var(--primary-foreground)" } as React.CSSProperties)
              : undefined
          }
        />
      )}
      <span
        data-button-light-text=""
        className="relative z-10 inline-flex items-center justify-center gap-2"
      >
        {children}
      </span>
      {hasText ? <ButtonPathLight /> : null}
    </Comp>
  );
}

export { Button, buttonVariants };
