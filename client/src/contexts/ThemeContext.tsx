import React, { createContext, useContext, useEffect, useState } from "react";
import { usePreferenceValues } from "@/hooks/usePreferences";

export type ResolvedTheme = "light" | "dark";

interface ThemeContextType {
  /** The theme actually shown (System resolved to light or dark). */
  theme: ResolvedTheme;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

const query = () => window.matchMedia("(prefers-color-scheme: light)");

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const { theme: preference, performanceMode } = usePreferenceValues();
  const [systemLight, setSystemLight] = useState(() => query().matches);

  useEffect(() => {
    const mq = query();
    const onChange = () => setSystemLight(mq.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  const theme: ResolvedTheme =
    preference === "light" || (preference === "system" && systemLight) ? "light" : "dark";

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle("light", theme === "light");
    root.classList.toggle("dark", theme === "dark");
    root.style.background = "";
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", theme === "light" ? "#f6f7f9" : "#14171c");
  }, [theme]);

  useEffect(() => {
    document.documentElement.classList.toggle("perf", performanceMode);
  }, [performanceMode]);

  return <ThemeContext.Provider value={{ theme }}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (!context) throw new Error("useTheme must be used within ThemeProvider");
  return context;
}
