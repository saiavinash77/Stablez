import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function getScoreColor(score: number): string {
  if (score >= 18) return "var(--score-excellent)";
  if (score >= 14) return "var(--score-good)";
  if (score >= 10) return "var(--score-average)";
  return "var(--score-poor)";
}

export function getScoreBadgeClass(score: number): string {
  if (score >= 18) return "badge-score-excellent";
  if (score >= 14) return "badge-score-good";
  if (score >= 10) return "badge-score-average";
  return "badge-score-poor";
}

export function getScoreLabel(score: number): string {
  if (score >= 18) return "Excellent";
  if (score >= 14) return "Good";
  if (score >= 10) return "Average";
  return "Needs Work";
}

export function formatDate(d: string | Date): string {
  const date = new Date(d);
  const now = new Date();
  const diff = Math.floor((now.getTime() - date.getTime()) / 1000);
  if (diff < 60) return "just now";
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  if (diff < 604800) return `${Math.floor(diff / 86400)}d ago`;
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

export function formatDuration(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m.toString().padStart(2, "0")}:${s.toString().padStart(2, "0")}`;
}

export function getInitials(name: string): string {
  return name
    .split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);
}

/**
 * Theme-aware utility functions
 */

/**
 * Get theme-specific class names conditionally
 * @param lightClass - Class name for light theme
 * @param darkClass - Class name for dark theme
 * @param resolvedTheme - Current resolved theme
 */
export function themeClass(
  lightClass: string, 
  darkClass: string, 
  resolvedTheme: "light" | "dark"
): string {
  return resolvedTheme === "light" ? lightClass : darkClass;
}

/**
 * Create theme-aware CSS custom property value
 * @param lightValue - Value for light theme
 * @param darkValue - Value for dark theme
 * @param resolvedTheme - Current resolved theme
 */
export function themeValue(
  lightValue: string, 
  darkValue: string, 
  resolvedTheme: "light" | "dark"
): string {
  return resolvedTheme === "light" ? lightValue : darkValue;
}

/**
 * Generate theme-aware shadow styles
 * @param resolvedTheme - Current resolved theme
 */
export function getThemeShadow(resolvedTheme: "light" | "dark") {
  return {
    sm: resolvedTheme === "light" ? "var(--shadow-sm)" : "var(--shadow-sm)",
    md: resolvedTheme === "light" ? "var(--shadow-md)" : "var(--shadow-md)",
    lg: resolvedTheme === "light" ? "var(--shadow-lg)" : "var(--shadow-lg)",
    glow: "var(--shadow-glow)",
    glowStrong: "var(--shadow-glow-strong)",
  };
}
