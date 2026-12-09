import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import type { SpaceLock } from "../hooks/use-space-lock";
import { setSidebarOpen } from "../store/sidebar-store";
import { CampusViewProvider } from "./campus-view-provider";
import { MeetingHeader } from "./meeting-header";

function lockOf(overrides: Partial<SpaceLock> = {}): SpaceLock {
  return {
    canChange: true,
    locked: false,
    spaceName: "Room 1",
    toggle: vi.fn(),
    ...overrides,
  };
}

function renderHeader(lock: SpaceLock | null, recording = false) {
  render(
    <CampusViewProvider>
      <MeetingHeader lock={lock} meeting={null} recording={recording} />
    </CampusViewProvider>,
  );
}

afterEach(() => act(() => setSidebarOpen(true)));

describe("MeetingHeader", () => {
  it("offers to lock the room the member is alone in, under its name", () => {
    const lock = lockOf();
    renderHeader(lock);

    expect(screen.getByRole("heading", { name: "Room 1" })).toBeInTheDocument();
    const button = screen.getByRole("button", { name: "Lock Room 1" });
    expect(button).toHaveAttribute("aria-pressed", "false");
    expect(button).toHaveAttribute("data-surface-role", "surface-elevated");
    fireEvent.click(button);

    expect(lock.toggle).toHaveBeenCalledOnce();
  });

  it("shows a locked room as the same toggle, pressed", () => {
    renderHeader(lockOf({ locked: true }));

    const button = screen.getByRole("button", { name: "Lock Room 1" });
    expect(button).toHaveAttribute("aria-pressed", "true");
    expect(button).not.toHaveAttribute("data-surface-role");
  });

  it("keeps the lock still until world is back", () => {
    renderHeader(lockOf({ canChange: false }));

    expect(screen.getByRole("button", { name: "Lock Room 1" })).toBeDisabled();
  });

  it("shows no lock outside a lockable room", () => {
    renderHeader(null);

    expect(
      screen.queryByRole("button", { name: /lock/i }),
    ).not.toBeInTheDocument();
  });

  it("marks a recorded space", () => {
    renderHeader(lockOf(), true);

    expect(
      screen.getByRole("img", { name: "This space is being recorded" }),
    ).toBeInTheDocument();
  });

  it("leaves an unrecorded space unmarked", () => {
    renderHeader(lockOf());

    expect(
      screen.queryByRole("img", { name: "This space is being recorded" }),
    ).not.toBeInTheDocument();
  });

  it("offers to open the sidebar only while it is closed", () => {
    act(() => setSidebarOpen(false));
    renderHeader(null);
    const open = screen.getByRole("button", { name: "Open sidebar" });

    fireEvent.click(open);

    expect(
      screen.queryByRole("button", { name: "Open sidebar" }),
    ).not.toBeInTheDocument();
    act(() => setSidebarOpen(false));
    expect(
      screen.getByRole("button", { name: "Open sidebar" }),
    ).toBeInTheDocument();
  });
});
