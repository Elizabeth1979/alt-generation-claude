"use client";

import React, {
  createContext,
  useContext,
  useEffect,
  useState,
  useSyncExternalStore,
} from "react";

type Theme = "dark" | "light" | "system";
type ResolvedTheme = Exclude<Theme, "system">;

interface ThemeProviderProps {
  children: React.ReactNode;
  defaultTheme?: Theme;
  storageKey?: string;
}

interface ThemeProviderState {
  theme: Theme;
  resolvedTheme: ResolvedTheme;
  setTheme: (theme: Theme) => void;
}

const initialState: ThemeProviderState = {
  theme: "system",
  resolvedTheme: "light",
  setTheme: () => null,
};

const ThemeProviderContext = createContext<ThemeProviderState>(initialState);

const isTheme = (value: string | null): value is Theme =>
  value === "dark" || value === "light" || value === "system";

const systemThemeQuery = "(prefers-color-scheme: dark)";
const getSystemTheme = (): ResolvedTheme =>
  window.matchMedia(systemThemeQuery).matches ? "dark" : "light";
const getServerSystemTheme = (): ResolvedTheme => "light";
const subscribeToSystemTheme = (onStoreChange: () => void) => {
  const mediaQuery = window.matchMedia(systemThemeQuery);
  mediaQuery.addEventListener("change", onStoreChange);
  return () => mediaQuery.removeEventListener("change", onStoreChange);
};

export function ThemeProvider({
  children,
  defaultTheme = "system",
  storageKey = "ui-theme",
  ...props
}: ThemeProviderProps) {
  const [theme, setTheme] = useState<Theme>(defaultTheme);
  const systemTheme = useSyncExternalStore(
    subscribeToSystemTheme,
    getSystemTheme,
    getServerSystemTheme
  );
  const resolvedTheme = theme === "system" ? systemTheme : theme;

  useEffect(() => {
    let cancelled = false;

    try {
      const storedTheme = window.localStorage.getItem(storageKey);
      if (isTheme(storedTheme)) {
        queueMicrotask(() => {
          if (!cancelled) setTheme(storedTheme);
        });
      }
    } catch {
      // Storage can be unavailable due to browser privacy or security settings.
    }

    return () => {
      cancelled = true;
    };
  }, [storageKey]);

  useEffect(() => {
    const root = window.document.documentElement;
    root.classList.remove("light", "dark");
    root.classList.add(resolvedTheme);
  }, [resolvedTheme]);

  const value = {
    theme,
    resolvedTheme,
    setTheme: (theme: Theme) => {
      try {
        window.localStorage.setItem(storageKey, theme);
      } catch {
        // The in-memory theme should still update when storage is unavailable.
      }
      setTheme(theme);
    },
  };

  return (
    <ThemeProviderContext.Provider {...props} value={value}>
      {children}
    </ThemeProviderContext.Provider>
  );
}

export const useTheme = () => {
  const context = useContext(ThemeProviderContext);

  if (context === undefined) throw new Error("useTheme must be used within a ThemeProvider");

  return context;
};
