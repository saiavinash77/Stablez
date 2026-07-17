"use client";

import React, { createContext, useContext, useEffect } from "react";
import { useThemeStorage, useSystemTheme, getResolvedTheme } from "@/hooks/useThemeStorage";

type Theme = "light" | "dark" | "system";

interface ThemeContextType {
  theme: Theme;
  resolvedTheme: "light" | "dark";
  setTheme: (theme: Theme) => void;
  isLoaded: boolean;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

export function useTheme() {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error("useTheme must be used within a ThemeProvider");
  }
  return context;
}

interface ThemeProviderProps {
  children: React.ReactNode;
  defaultTheme?: Theme;
}

export function ThemeProvider({ children, defaultTheme = "system" }: ThemeProviderProps) {
  const { theme, setTheme, isLoaded } = useThemeStorage(defaultTheme);
  const systemTheme = useSystemTheme();
  const resolvedTheme = getResolvedTheme(theme, systemTheme);

  // Apply theme to document when it changes
  useEffect(() => {
    // Only apply theme changes on the client side after loading
    if (!isLoaded) return;

    const root = document.documentElement;
    
    // Remove existing theme classes
    root.classList.remove("light", "dark");
    
    // Add current resolved theme class
    root.classList.add(resolvedTheme);
    
    // Set data attribute for CSS specificity and debugging
    root.setAttribute("data-theme", resolvedTheme);
    
    // Dispatch custom event for theme change (useful for components that need to react)
    window.dispatchEvent(new CustomEvent("themechange", { 
      detail: { theme, resolvedTheme } 
    }));
  }, [theme, resolvedTheme, isLoaded]);

  return (
    <ThemeContext.Provider
      value={{
        theme,
        resolvedTheme,
        setTheme,
        isLoaded,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
}