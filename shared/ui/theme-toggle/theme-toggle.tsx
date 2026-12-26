"use client";

import { MoonIcon } from "@phosphor-icons/react/dist/ssr/Moon";
import { SunIcon } from "@phosphor-icons/react/dist/ssr/Sun";
import { cn } from "cn";

import { utilityControlClassName } from "../floating-control";
import { useThemeToggle } from "./use-theme-toggle";

export function ThemeToggle({ className }: { className?: string }) {
  const { isDark, label, toggle } = useThemeToggle();

  return (
    <button
      type="button"
      aria-label={label}
      aria-pressed={isDark}
      title={label}
      onClick={toggle}
      className={cn(utilityControlClassName, className)}
    >
      {isDark ? (
        <SunIcon aria-hidden size={16} weight="regular" />
      ) : (
        <MoonIcon aria-hidden size={16} weight="regular" />
      )}
    </button>
  );
}
