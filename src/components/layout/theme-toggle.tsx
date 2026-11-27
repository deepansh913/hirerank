"use client";

import { Moon, Sun, Monitor } from "lucide-react";
import { useTheme } from "@/components/layout/theme-provider";
import { Button } from "@/components/ui/button";

export function ThemeToggle() {
  const { theme, setTheme } = useTheme();
  const next = theme === "light" ? "dark" : theme === "dark" ? "system" : "light";
  return (
    <Button
      variant="ghost"
      size="icon"
      aria-label={`Switch theme (current: ${theme})`}
      title={`Theme: ${theme} — click to change`}
      onClick={() => setTheme(next)}
    >
      {theme === "light" ? <Sun /> : theme === "dark" ? <Moon /> : <Monitor />}
    </Button>
  );
}
