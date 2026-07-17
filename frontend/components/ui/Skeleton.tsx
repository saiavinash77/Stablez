"use client";

import { cn } from "@/lib/utils";
import { Loader2 } from "lucide-react";

interface SkeletonProps {
  className?: string;
  variant?: "text" | "circle" | "rect";
}

export function Skeleton({ className, variant = "rect" }: SkeletonProps) {
  const variants = {
    text: "h-4 rounded",
    circle: "rounded-full",
    rect: "rounded-xl",
  };

  return <div className={cn("skeleton", variants[variant], className)} />;
}

export function LoadingSpinner({ className }: { className?: string }) {
  return (
    <div className={cn("flex items-center justify-center", className)}>
      <Loader2 className="w-8 h-8 animate-spin text-[var(--accent)]" />
    </div>
  );
}

export function PageLoader() {
  return (
    <div className="flex items-center justify-center min-h-[60vh]">
      <div className="text-center">
        <div className="w-12 h-12 border-3 border-[var(--accent)] border-t-transparent rounded-full animate-spin mx-auto mb-4" />
        <p className="text-sm text-[var(--text-secondary)]">Loading...</p>
      </div>
    </div>
  );
}
