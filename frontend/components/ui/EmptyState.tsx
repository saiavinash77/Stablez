"use client";

import { cn } from "@/lib/utils";
import { Compass, FileSearch, Users, Inbox } from "lucide-react";

interface EmptyStateProps {
  icon?: "compass" | "search" | "users" | "inbox";
  title: string;
  description?: string;
  action?: React.ReactNode;
  className?: string;
}

const iconMap = {
  compass: Compass,
  search: FileSearch,
  users: Users,
  inbox: Inbox,
};

export function EmptyState({ icon = "compass", title, description, action, className }: EmptyStateProps) {
  const Icon = iconMap[icon];

  return (
    <div className={cn("flex flex-col items-center justify-center text-center py-12 px-6", className)}>
      <div className="w-14 h-14 rounded-2xl bg-[var(--bg-surface-raised)] border border-[var(--border-subtle)] flex items-center justify-center mb-4">
        <Icon className="w-6 h-6 text-[var(--text-tertiary)]" />
      </div>
      <h3 className="text-base font-semibold text-[var(--text-primary)] mb-1">{title}</h3>
      {description && <p className="text-sm text-[var(--text-secondary)] max-w-sm">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
