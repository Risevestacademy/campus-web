import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { HeroMobileMenu } from "./hero-mobile-menu";
import { enterCampusHref, navigationLinks } from "./navigation-links";

const analytics = vi.hoisted(() => ({
  denyAnalyticsConsent: vi.fn(),
  grantAnalyticsConsent: vi.fn(),
  readAnalyticsConsent: vi.fn(() => Promise.resolve("unavailable")),
  watchAnalyticsConsent: vi.fn(() => () => undefined),
}));

vi.mock("@/core/analytics/client", () => analytics);

beforeEach(() => {
  document.documentElement.dataset.theme = "light";
  window.localStorage.clear();
});

describe("HeroMobileMenu", () => {
  it("reveals the navigation links when opened", () => {
    render(<HeroMobileMenu />);

    expect(screen.queryByRole("navigation")).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Open menu" }));

    expect(screen.getByRole("button", { name: "Close menu" })).toHaveAttribute(
      "aria-expanded",
      "true",
    );

    for (const { label, href } of navigationLinks) {
      expect(screen.getByRole("link", { name: label })).toHaveAttribute(
        "href",
        href,
      );
    }

    expect(screen.getByRole("link", { name: "Enter Campus" })).toHaveAttribute(
      "href",
      enterCampusHref,
    );
  });

  it("closes after a link is chosen", () => {
    render(<HeroMobileMenu />);

    fireEvent.click(screen.getByRole("button", { name: "Open menu" }));
    fireEvent.click(screen.getByRole("link", { name: "FAQs" }));

    expect(screen.queryByRole("navigation")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Open menu" })).toHaveAttribute(
      "aria-expanded",
      "false",
    );
  });

  it("closes on Escape and returns focus to the menu button", () => {
    render(<HeroMobileMenu />);

    fireEvent.click(screen.getByRole("button", { name: "Open menu" }));
    fireEvent.keyDown(screen.getByRole("link", { name: "FAQs" }), {
      key: "Escape",
    });

    const button = screen.getByRole("button", { name: "Open menu" });

    expect(screen.queryByRole("navigation")).not.toBeInTheDocument();
    expect(button).toHaveFocus();
  });

  it("switches the theme from the menu and stays open", () => {
    render(<HeroMobileMenu />);

    fireEvent.click(screen.getByRole("button", { name: "Open menu" }));
    fireEvent.click(
      screen.getByRole("button", { name: "Switch to dark mode" }),
    );

    expect(document.documentElement).toHaveAttribute("data-theme", "dark");
    expect(
      screen.getByRole("button", { name: "Switch to light mode" }),
    ).toHaveAttribute("aria-pressed", "true");
  });
});

// The consent store is a module singleton, so each case loads a fresh one.
describe("HeroMobileMenu privacy choices", () => {
  afterEach(() => {
    vi.resetModules();
  });

  async function openFreshMenu(consent: string) {
    analytics.readAnalyticsConsent.mockResolvedValue(consent);
    const { AnalyticsConsentBanner } = await import("@/core/analytics/consent");
    const { HeroMobileMenu: FreshMenu } = await import("./hero-mobile-menu");
    render(
      <>
        <FreshMenu />
        <AnalyticsConsentBanner />
      </>,
    );
    fireEvent.click(screen.getByRole("button", { name: "Open menu" }));
  }

  it("leaves Privacy choices out where analytics is not set up", async () => {
    await openFreshMenu("unavailable");
    await vi.waitFor(() =>
      expect(analytics.readAnalyticsConsent).toHaveBeenCalled(),
    );
    await Promise.resolve();

    expect(
      screen.queryByRole("button", { name: "Privacy choices" }),
    ).not.toBeInTheDocument();
  });

  it("reopens the analytics choice and keeps the menu open behind it", async () => {
    await openFreshMenu("granted");

    const item = await screen.findByRole("button", {
      name: "Privacy choices",
    });
    item.focus();
    fireEvent.click(item);

    expect(
      screen.getByRole("region", { name: "Analytics cookies" }),
    ).toHaveFocus();
    expect(item).toHaveAttribute("aria-expanded", "true");

    fireEvent.click(screen.getByRole("button", { name: "Reject" }));

    expect(item).toHaveFocus();
  });
});
