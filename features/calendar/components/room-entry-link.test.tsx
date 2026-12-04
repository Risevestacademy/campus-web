import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import type Link from "next/link";
import type { ComponentProps } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { RoomEntryLink } from "./room-entry-link";

const mocks = vi.hoisted(() => ({
  enterRoom: vi.fn(),
  pathname: vi.fn(),
  push: vi.fn(),
  sendGoToSpace: vi.fn(),
  toast: vi.fn(),
}));

vi.mock("../services/room-entry-api.adapter", () => ({
  enterRoom: mocks.enterRoom,
}));
// The real Link only calls onNavigate under a running Next router, and not for
// a click with a modifier key or on another button, which the browser keeps. This
// stands in for it the same way; the calendar e2e spec covers the real one.
vi.mock("next/link", () => ({
  default: ({
    onNavigate,
    prefetch: _prefetch,
    ...props
  }: ComponentProps<typeof Link>) => (
    <a
      {...props}
      href={String(props.href)}
      onClick={(event) => {
        const own =
          event.button === 0 &&
          !(event.metaKey || event.ctrlKey || event.shiftKey || event.altKey);
        if (!own) return;
        event.preventDefault();
        onNavigate?.({ preventDefault: () => undefined });
      }}
    />
  ),
}));
vi.mock("next/navigation", () => ({
  usePathname: mocks.pathname,
  useRouter: () => ({ push: mocks.push }),
}));
vi.mock("@/core/realtime", () => ({
  movementFor: () => ({ sendGoToSpace: mocks.sendGoToSpace }),
}));
vi.mock("@/shared/ui/toast", () => ({ toast: { add: mocks.toast } }));

const entered = { kind: "entered", cohortId: "c-1", spaceKey: "pod-a" };

function press() {
  render(<RoomEntryLink code="k3F9xQ2pLm">Go to room</RoomEntryLink>);
  fireEvent.click(screen.getByRole("link", { name: "Go to room" }));
}

beforeEach(() => {
  vi.clearAllMocks();
  mocks.enterRoom.mockResolvedValue(entered);
  mocks.pathname.mockReturnValue("/campus/c-1/calendar");
  mocks.sendGoToSpace.mockReturnValue(true);
});

describe("RoomEntryLink", () => {
  it("keeps the join page as its address, for a new tab", () => {
    render(<RoomEntryLink code="k3F9xQ2pLm">Go to room</RoomEntryLink>);

    expect(screen.getByRole("link")).toHaveAttribute(
      "href",
      "/join/k3F9xQ2pLm",
    );
  });

  it.each([
    ["a command click", { metaKey: true }],
    ["a control click", { ctrlKey: true }],
    ["a middle click", { button: 1 }],
  ])(
    "leaves %s to the browser: it enters nothing and walks nowhere",
    (_, init) => {
      render(<RoomEntryLink code="k3F9xQ2pLm">Go to room</RoomEntryLink>);

      fireEvent.click(screen.getByRole("link", { name: "Go to room" }), init);

      expect(mocks.enterRoom).not.toHaveBeenCalled();
      expect(mocks.sendGoToSpace).not.toHaveBeenCalled();
      expect(mocks.push).not.toHaveBeenCalled();
    },
  );

  it("enters, walks to the room and shows the map", async () => {
    press();

    await waitFor(() => expect(mocks.push).toHaveBeenCalledWith("/campus/c-1"));
    expect(mocks.enterRoom).toHaveBeenCalledWith(
      expect.anything(),
      "k3F9xQ2pLm",
    );
    expect(mocks.sendGoToSpace).toHaveBeenCalledWith("pod-a");
    expect(mocks.toast).not.toHaveBeenCalled();
  });

  it("only walks when the map is already on screen", async () => {
    mocks.pathname.mockReturnValue("/campus/c-1");

    press();

    await waitFor(() => expect(mocks.sendGoToSpace).toHaveBeenCalled());
    expect(mocks.push).not.toHaveBeenCalled();
  });

  it.each([
    ["unusable", "That room link no longer works."],
    ["unavailable", "We couldn't open that room. Try again."],
  ])("stays put and says so when the link is %s", async (kind, title) => {
    mocks.enterRoom.mockResolvedValue({ kind });

    press();

    await waitFor(() =>
      expect(mocks.toast).toHaveBeenCalledWith({ title, type: "warning" }),
    );
    expect(mocks.sendGoToSpace).not.toHaveBeenCalled();
    expect(mocks.push).not.toHaveBeenCalled();
  });

  it("stays put while the world socket is down", async () => {
    mocks.sendGoToSpace.mockReturnValue(false);

    press();

    await waitFor(() => expect(mocks.toast).toHaveBeenCalled());
    expect(mocks.push).not.toHaveBeenCalled();
  });
});
