"use client";

import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn, getScoreLabel } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold transition-colors focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2",
  {
    variants: {
      variant: {
        default: "border-transparent bg-background-raised text-foreground-secondary hover:bg-background-hover",
        secondary: "border-transparent bg-background-surface text-foreground hover:bg-background-raised",
        destructive: "border-transparent bg-danger text-white hover:brightness-110",
        outline: "border-border-default text-foreground hover:bg-background-surface",
        // Score variants
        "score-excellent": "border-transparent bg-score-excellent text-black",
        "score-good": "border-transparent bg-score-good text-black", 
        "score-average": "border-transparent bg-score-average text-white",
        "score-poor": "border-transparent bg-score-poor text-white",
        // Status variants
        "status-success": "border-success/20 bg-success-bg text-success",
        "status-warning": "border-warning/20 bg-warning-bg text-warning",
        "status-error": "border-danger/20 bg-danger-bg text-danger",
        "status-info": "border-info/20 bg-info-bg text-info",
      },
      size: {
        sm: "px-2 py-0.5 text-xs",
        md: "px-2.5 py-0.5 text-xs",
        lg: "px-3 py-1 text-sm",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "md",
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, size, ...props }: BadgeProps) {
  return (
    <div className={cn(badgeVariants({ variant, size }), className)} {...props} />
  );
}

interface ScoreBadgeProps {
  score: number;
  max?: number;
  size?: "sm" | "md" | "lg";
  showLabel?: boolean;
  className?: string;
}

function ScoreBadge({ score, max = 20, size = "md", showLabel = true, className }: ScoreBadgeProps) {
  const getScoreVariant = (score: number) => {
    if (score >= 18) return "score-excellent";
    if (score >= 14) return "score-good";
    if (score >= 10) return "score-average";
    return "score-poor";
  };

  return (
    <Badge
      variant={getScoreVariant(score)}
      size={size}
      className={cn("gap-1.5 font-bold", className)}
    >
      <span>{score}/{max}</span>
      {showLabel && (
        <span className="opacity-80 font-medium">
          · {getScoreLabel(score)}
        </span>
      )}
    </Badge>
  );
}

// Legacy Badge component for backwards compatibility
interface LegacyBadgeProps {
  children: React.ReactNode;
  variant?: "default" | "score" | "status" | "outline";
  score?: number;
  className?: string;
}

type BadgeVariant = NonNullable<VariantProps<typeof badgeVariants>["variant"]>;

function LegacyBadge({ children, variant = "default", score, className }: LegacyBadgeProps) {
  if (variant === "score" && score !== undefined) {
    return (
      <ScoreBadge score={score} className={className} />
    );
  }

  const variantMap: Record<NonNullable<LegacyBadgeProps["variant"]>, BadgeVariant> = {
    default: "default",
    status: "status-success",
    outline: "outline",
    score: "default",
  };

  return (
    <Badge variant={variantMap[variant]} className={className}>
      {children}
    </Badge>
  );
}

export { Badge, ScoreBadge, LegacyBadge, badgeVariants };