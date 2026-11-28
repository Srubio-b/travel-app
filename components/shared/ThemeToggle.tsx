"use client";

import { useTranslations } from "next-intl";
import { useTheme } from "@/components/shared/ThemeProvider";
import { IconMoon, IconSun } from "@/components/shared/Icons";

export function ThemeToggle() {
  const { theme, toggleTheme } = useTheme();
  const t = useTranslations("common");
  const isDark = theme === "dark";

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-pressed={isDark}
      aria-label={isDark ? t("themeToggleLight") : t("themeToggleDark")}
      title={isDark ? t("themeToggleLight") : t("themeToggleDark")}
      className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-border bg-surface text-fg transition-colors duration-150 hover:border-primary/50 hover:bg-surface-subtle hover:text-primary"
    >
      {isDark ? <IconSun className="h-4 w-4" /> : <IconMoon className="h-4 w-4" />}
    </button>
  );
}
