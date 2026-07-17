"use client";

import { cn } from "@/lib/utils";

interface ProgressBarProps {
  value: number;
  max?: number;
  size?: "sm" | "md" | "lg";
  showValue?: boolean;
  label?: string;
  className?: string;
}

export function ProgressBar({ value, max = 5, size = "md", showValue = true, label, className }: ProgressBarProps) {
  const percentage = Math.min(100, Math.max(0, (value / max) * 100));

  const colors =
    percentage >= 80
      ? "var(--success)"
      : percentage >= 60
      ? "var(--accent)"
      : percentage >= 40
      ? "var(--warning)"
      : "var(--danger)";

  const heights = { sm: "h-1.5", md: "h-2", lg: "h-3" };

  return (
    <div className={cn("w-full", className)}>
      {(label || showValue) && (
        <div className="flex items-center justify-between mb-1.5">
          {label && <span className="text-sm text-[var(--text-secondary)]">{label}</span>}
          {showValue && (
            <span className="text-sm font-semibold tabular-nums" style={{ color: colors }}>
              {value.toFixed(1)}/{max}
            </span>
          )}
        </div>
      )}
      <div className={cn("w-full bg-[var(--border-subtle)] rounded-full overflow-hidden", heights[size])}>
        <div
          className="h-full rounded-full transition-all duration-700 ease-out"
          style={{ width: `${percentage}%`, backgroundColor: colors }}
        />
      </div>
    </div>
  );
}
