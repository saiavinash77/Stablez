"use client";

import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";
import { Loader2 } from "lucide-react";

const buttonVariants = cva(
  "inline-flex items-center justify-center whitespace-nowrap text-sm font-medium transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50",
  {
    variants: {
      variant: {
        primary: 
          "bg-accent text-black hover:brightness-110 hover:-translate-y-px hover:shadow-glow active:translate-y-0 active:scale-98",
        secondary: 
          "bg-transparent border border-border-default text-foreground hover:bg-background-raised hover:border-border-strong active:scale-98",
        ghost: 
          "bg-transparent text-foreground-secondary hover:bg-background-raised hover:text-foreground",
        destructive: 
          "bg-danger text-white hover:brightness-110 hover:-translate-y-px hover:shadow-lg active:translate-y-0 active:scale-98",
        outline: 
          "border border-border-default bg-transparent text-foreground hover:bg-background-surface hover:border-border-strong",
        link: 
          "text-accent underline-offset-4 hover:underline",
      },
      size: {
        sm: "h-8 px-3 text-xs rounded-md gap-1",
        md: "h-10 px-4 py-2 rounded-md gap-2",
        lg: "h-11 px-8 text-base rounded-md gap-2",
        xl: "h-12 px-10 text-lg rounded-lg gap-3",
        icon: "h-10 w-10 rounded-md",
      },
    },
    defaultVariants: {
      variant: "primary",
      size: "md",
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
  loading?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, loading, leftIcon, rightIcon, children, disabled, ...props }, ref) => {
    const isDisabled = disabled || loading;

    return (
      <button
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        disabled={isDisabled}
        {...props}
      >
        {loading ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : (
          leftIcon
        )}
        {children}
        {!loading && rightIcon}
      </button>
    );
  }
);
Button.displayName = "Button";

export { Button, buttonVariants };