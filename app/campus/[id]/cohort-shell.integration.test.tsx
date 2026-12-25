import { render, screen, within } from "@testing-library/react";
import type { ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";

import type { Session } from "@/features/auth";

import { CohortShell } from "./cohort-shell";

vi.mock("@/features/auth", () => import("@/tests/fixtures/route-access-stub"));
vi.mock("@/features/admin", () => ({
  AdminSidebar: () => <nav aria-label="Administration pages" />,
}));
vi.mock("@/features/campus", () => ({
  CampusShell: ({
    administrationPanel,
    viewer,
    children,
  }: {
    administrationPanel?: ReactNode;
    viewer?: object;
    children: ReactNode;
  }) => (
    <div>
      {administrationPanel}
      <output aria-label="Viewer fields">
        {Object.keys(viewer ?? {})
          .sort()
          .join(",")}
      </output>
      {children}
    </div>
  ),
  PresenceSessionGate: ({
    cohortId,
    children,
  }: {
    cohortId: string;
    children: ReactNode;
  }) => <section aria-label={`Join gate for ${cohortId}`}>{children}</section>,
  SidebarCollapseButton: () => null,
}));
vi.mock("@/features/roster", () => ({ CampusOverviewPanel: () => null }));
vi.mock("server-only", () => ({}));

function sessionAs(systemRole: Session["user"]["systemRole"]): Session {
  return {
    expiresAt: "2099-01-01T00:00:00.000Z",
    inviteId: null,
    scope: "full_access",
    memberships: [],
    user: {
      id: "user-1",
      displayName: "Ada Lovelace",
      email: "ada@campus.local",
      avatarUrl: null,
      systemRole,
    },
  };
}

describe("CohortShell", () => {
  it("puts the page behind Join for its own cohort", () => {
    render(
      <CohortShell cohortId="c-1" session={sessionAs("user")}>
        <p>Page</p>
      </CohortShell>,
    );

    expect(
      within(
        screen.getByRole("region", { name: "Join gate for c-1" }),
      ).getByText("Page"),
    ).toBeVisible();
  });

  it.each([
    ["user", false],
    ["admin", true],
    ["super_admin", true],
  ] as const)("gives a %s the administration sidebar: %s", (role, shown) => {
    render(
      <CohortShell cohortId="c-1" session={sessionAs(role)}>
        <p>Page</p>
      </CohortShell>,
    );

    expect(
      screen.queryByRole("navigation", { name: "Administration pages" }) !==
        null,
    ).toBe(shown);
  });

  // The shell hands its viewer to client components, so it is sent to the
  // browser.
  it("hands the browser only the member's id, name and picture", () => {
    render(
      <CohortShell cohortId="c-1" session={sessionAs("admin")}>
        <p>Page</p>
      </CohortShell>,
    );

    expect(
      screen.getByRole("status", { name: "Viewer fields" }),
    ).toHaveTextContent("avatarUrl,displayName,id");
  });
});
