"use client";

import { ShieldCheckIcon } from "@phosphor-icons/react/dist/ssr/ShieldCheck";
import { cn } from "cn";

import { utilityControlClassName } from "@/shared/ui/floating-control";

import { useAnalyticsConsent } from "./use-analytics-consent";

// On every page beside the theme toggle, so withdrawing is as easy as
// accepting.
export function PrivacyChoicesButton({ className }: { className?: string }) {
  const { canReopen, isOpen, toggle } = useAnalyticsConsent();

  if (!canReopen) return null;

  return (
    <button
      type="button"
      aria-label="Privacy choices"
      title="Privacy choices"
      aria-expanded={isOpen}
      onClick={toggle}
      className={cn(utilityControlClassName, className)}
    >
      <ShieldCheckIcon aria-hidden size={16} weight="regular" />
    </button>
  );
}
