"use client";

import { ListIcon } from "@phosphor-icons/react/dist/ssr/List";
import { MoonIcon } from "@phosphor-icons/react/dist/ssr/Moon";
import { ShieldCheckIcon } from "@phosphor-icons/react/dist/ssr/ShieldCheck";
import { SunIcon } from "@phosphor-icons/react/dist/ssr/Sun";
import { XIcon } from "@phosphor-icons/react/dist/ssr/X";
import Link from "next/link";
import { type KeyboardEvent, useRef, useState } from "react";

import { useAnalyticsConsent } from "@/core/analytics/consent";
import { useThemeToggle } from "@/shared/ui/theme-toggle/use-theme-toggle";

import { enterCampusHref, navigationLinks } from "./navigation-links";

const UTILITY_ITEM =
  "flex w-full cursor-pointer items-center gap-2 rounded-lg px-3 py-3 text-left text-base outline-neutral-50 hover:bg-neutral-50/15 focus-visible:outline-2 active:bg-neutral-50/25";

function ThemeMenuItem() {
  const { isDark, label, toggle } = useThemeToggle();
  const Icon = isDark ? SunIcon : MoonIcon;

  return (
    <button
      type="button"
      aria-label={label}
      aria-pressed={isDark}
      onClick={toggle}
      className={UTILITY_ITEM}
    >
      <Icon aria-hidden size={18} weight="regular" />
      {isDark ? "Light mode" : "Dark mode"}
    </button>
  );
}

// The menu stays open, so the consent notice can hand focus back to this item.
function PrivacyMenuItem() {
  const { canReopen, isOpen, toggle } = useAnalyticsConsent();

  if (!canReopen) return null;

  return (
    <button
      type="button"
      aria-expanded={isOpen}
      onClick={toggle}
      className={UTILITY_ITEM}
    >
      <ShieldCheckIcon aria-hidden size={18} weight="regular" />
      Privacy choices
    </button>
  );
}

export function HeroMobileMenu() {
  const [isOpen, setIsOpen] = useState(false);
  const buttonReference = useRef<HTMLButtonElement>(null);

  function closeOnEscape(event: KeyboardEvent) {
    if (event.key !== "Escape" || !isOpen) return;

    setIsOpen(false);
    buttonReference.current?.focus();
  }

  return (
    // The phone's theme and Privacy choices controls live in this menu, so the
    // root pair steps aside below md (app/utility-controls.tsx).
    <div
      data-theme-toggle-host="phone"
      className="md:hidden"
      onKeyDown={closeOnEscape}
    >
      <button
        ref={buttonReference}
        type="button"
        aria-label={isOpen ? "Close menu" : "Open menu"}
        aria-expanded={isOpen}
        aria-controls="hero-mobile-menu"
        onClick={() => setIsOpen((current) => !current)}
        className="hover:bg-primary-hover active:bg-primary-active dark:hover:bg-cobalt-700 dark:active:bg-cobalt-800 outline-primary-foreground grid size-10 cursor-pointer place-items-center rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2"
      >
        {isOpen ? (
          <XIcon aria-hidden size={24} weight="regular" />
        ) : (
          <ListIcon aria-hidden size={24} weight="regular" />
        )}
      </button>

      {isOpen && (
        <nav
          id="hero-mobile-menu"
          aria-label="Primary"
          className="absolute top-full right-0 z-20 mt-2 w-[40vw] min-w-48 rounded-2xl bg-neutral-950/70 p-2 text-neutral-50 shadow-lg backdrop-blur-md"
        >
          <ul>
            {navigationLinks.map(({ label, href }) => (
              <li key={href}>
                <Link
                  href={href}
                  onClick={() => setIsOpen(false)}
                  className="block rounded-lg px-3 py-3 text-base outline-neutral-50 hover:bg-neutral-50/15 focus-visible:outline-2 active:bg-neutral-50/25"
                >
                  {label}
                </Link>
              </li>
            ))}
          </ul>
          <Link
            href={enterCampusHref}
            onClick={() => setIsOpen(false)}
            className="bg-accent text-accent-foreground hover:bg-accent-hover active:bg-accent-active mt-2 block rounded-lg px-3 py-3 text-center text-base font-medium outline-neutral-50 focus-visible:outline-2 focus-visible:outline-offset-2"
          >
            Enter Campus
          </Link>
          <div className="mt-2 border-t border-neutral-50/20 pt-2">
            <ThemeMenuItem />
            <PrivacyMenuItem />
          </div>
        </nav>
      )}
    </div>
  );
}
