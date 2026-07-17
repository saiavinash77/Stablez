"use client";

import { useTheme } from "@/contexts/ThemeContext";
import { Sun, Moon, Monitor } from "lucide-react";
import { cn } from "@/lib/utils";

interface ThemeToggleProps {
  className?: string;
  compact?: boolean;
}

export default function ThemeToggle({ className, compact = false }: ThemeToggleProps) {
  const { theme, setTheme } = useTheme();

  const themes = [
    { value: "light", icon: Sun, label: "Light" },
    { value: "dark", icon: Moon, label: "Dark" },
    { value: "system", icon: Monitor, label: "System" },
  ] as const;

  if (compact) {
    // Compact single button that cycles through themes
    const currentIndex = themes.findIndex(t => t.value === theme);
    const nextTheme = themes[(currentIndex + 1) % themes.length];
    const CurrentIcon = themes[currentIndex]?.icon || Moon;

    return (
      <button
        onClick={() => setTheme(nextTheme.value)}
        className={cn(
          "flex items-center justify-center w-9 h-9 rounded-xl",
          "text-foreground-secondary hover:text-foreground",
          "bg-transparent hover:bg-background-raised",
          "border border-transparent hover:border-border-subtle",
          "transition-all duration-200",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2",
          className
        )}
        title={`Switch to ${nextTheme.label.toLowerCase()} theme`}
        aria-label={`Switch to ${nextTheme.label.toLowerCase()} theme`}
      >
        <CurrentIcon className="w-4 h-4" />
      </button>
    );
  }

  return (
    <div className={cn(
      "flex items-center rounded-xl bg-background-surface border border-border-subtle p-1", 
      className
    )}>
      {themes.map(({ value, icon: Icon, label }) => (
        <button
          key={value}
          onClick={() => setTheme(value)}
          className={cn(
            "flex items-center justify-center min-w-[32px] h-8 px-2 rounded-lg text-xs font-medium transition-all duration-200",
            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2",
            theme === value
              ? "bg-accent text-black shadow-sm"
              : "text-foreground-secondary hover:text-foreground hover:bg-background-raised"
          )}
          title={`Switch to ${label.toLowerCase()} theme`}
          aria-label={`Switch to ${label.toLowerCase()} theme`}
          aria-pressed={theme === value}
        >
          <Icon className="w-3.5 h-3.5" />
          <span className="ml-1.5 hidden sm:inline">{label}</span>
        </button>
      ))}
    </div>
  );
}