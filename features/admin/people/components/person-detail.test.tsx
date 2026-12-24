import { act, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { presenceFor } from "@/core/presence";
import { snapshotFrame } from "@/tests/fixtures/snapshot-frame";

import type { Person } from "../types/people.types";
import type { PersonAttendanceRead } from "../types/person-attendance.types";
import { PersonDetail } from "./person-detail";

const COHORT_ID = "person-cohort";

function person(overrides: Partial<Person> = {}): Person {
  return {
    id: "user-1",
    email: "ada@campus.local",
    firstName: "Ada",
    lastName: "Lovelace",
    displayName: null,
    avatarUrl: null,
    systemRole: "user",
    status: "active",
    role: "student",
    trackId: "t-1",
    trackName: "Backend",
    accessExpiresAt: null,
    ...overrides,
  };
}

function run(
  id: string,
  title: string,
  status: "present" | "partial" | "absent",
  presentMinutes: number,
  startsAt = "2026-09-30T14:00:00.000Z",
) {
  return {
    id,
    title,
    startsAt,
    endsAt: new Date(Date.parse(startsAt) + 60 * 60_000).toISOString(),
    presentSeconds: presentMinutes * 60,
    status,
  };
}

function attended(
  runs: ReturnType<typeof run>[],
  totals = { classes: runs.length, partial: 0, absent: 0 },
  percentage = 0,
): PersonAttendanceRead {
  return { kind: "loaded", ...totals, percentage, runs };
}

const NONE = attended([]);

function renderDetail(
  who: Person = person(),
  attendance: PersonAttendanceRead = NONE,
) {
  return render(
    <PersonDetail
      cohortId={COHORT_ID}
      cohortName="Cohort 2"
      person={who}
      attendance={attendance}
    />,
  );
}

function stat(label: string) {
  return screen.getByText(label).closest("div")!;
}

afterEach(() => presenceFor(COHORT_ID).getState().clear());

describe("PersonDetail", () => {
  it("names the person, their role, track and cohort, and links their email", () => {
    renderDetail();

    expect(
      screen.getByRole("heading", { level: 1, name: "Ada Lovelace" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Student · Backend · Cohort 2")).toBeVisible();
    expect(
      screen.getAllByRole("link", { name: "Email Ada" })[0],
    ).toHaveAttribute("href", "mailto:ada@campus.local");
    expect(screen.getByRole("link", { name: "People" })).toHaveAttribute(
      "href",
      `/campus/${COHORT_ID}/people`,
    );
  });

  it("badges a system administrator as Admin, as the list does", () => {
    renderDetail(person({ systemRole: "super_admin" }));

    expect(screen.getByText("Admin")).toBeVisible();
    expect(screen.queryByText("Student")).not.toBeInTheDocument();
  });

  it("names an ordinary member by their cohort role, not as an Admin", () => {
    renderDetail(person({ role: "mentor" }));

    expect(screen.getByText("Mentor · Backend · Cohort 2")).toBeVisible();
    expect(screen.queryByText("Admin")).not.toBeInTheDocument();
  });

  it("shows live status and follows it", () => {
    presenceFor(COHORT_ID)
      .getState()
      .apply(
        snapshotFrame({
          map: { id: "campus", version: "v1", width: 10, height: 10 },
          players: [
            {
              userId: "user-1",
              x: 0,
              y: 0,
              facing: "down",
              displayName: "Ada",
              spriteKey: null,
              status: "available",
              statusUntil: null,
              spaceKey: "_default",
            },
          ],
        }),
      );
    renderDetail();
    expect(screen.getByText("Available")).toBeVisible();

    act(() =>
      presenceFor(COHORT_ID).getState().apply({
        type: "statusChanged",
        userId: "user-1",
        status: "away",
        until: null,
      }),
    );

    expect(screen.getByText("Away")).toBeVisible();
  });

  it("shows the attendance blocks only, with nothing that has no source", () => {
    renderDetail();

    expect(
      screen.getByRole("heading", { name: "Attendance history" }),
    ).toBeVisible();
    for (const gone of [
      "On campus",
      "Suggested next step",
      "Check-ins passed",
    ]) {
      expect(screen.queryByText(gone)).not.toBeInTheDocument();
    }
    expect(
      screen.queryByRole("button", { name: "Ask mentor to check in" }),
    ).not.toBeInTheDocument();
    expect(screen.queryByText(/classroom/i)).not.toBeInTheDocument();
  });

  describe("attendance", () => {
    const WEEK = attended(
      [
        run(
          "a3",
          "Design Foundations",
          "absent",
          0,
          "2026-09-30T14:00:00.000Z",
        ),
        run(
          "a2",
          "UX Writing studio",
          "partial",
          22,
          "2026-09-30T10:00:00.000Z",
        ),
        run(
          "a1",
          "Design Foundations",
          "present",
          58,
          "2026-09-28T14:00:00.000Z",
        ),
      ],
      { classes: 3, partial: 1, absent: 1 },
      60,
    );

    it("shows the figures campus-api tallied", () => {
      renderDetail(person(), WEEK);

      expect(within(stat("Attendance")).getByText("60%")).toBeVisible();
      expect(
        within(stat("Attendance")).getByText("Across 3 classes"),
      ).toBeVisible();
      // (0 + 22 + 58) / 3 minutes
      expect(within(stat("Avg time in class")).getByText("27")).toBeVisible();
      expect(within(stat("Classes missed")).getByText("1")).toBeVisible();
      expect(within(stat("Classes missed")).getByText("of 3")).toBeVisible();
      expect(
        within(stat("Classes missed")).getByText("1 attended in part"),
      ).toBeVisible();
    });

    it("lists each class, newest first, with the time in it", () => {
      renderDetail(person(), WEEK);

      const rows = screen
        .getAllByRole("listitem")
        .filter((row) => /Time in class/.test(row.textContent ?? ""));

      expect(rows).toHaveLength(3);
      expect(rows[0]).toHaveTextContent("Design Foundations");
      expect(rows[0]).toHaveTextContent("Time in class 0 of 60 min");
      expect(rows[0]).toHaveTextContent("Absent");
      expect(rows[1]).toHaveTextContent("UX Writing studio");
      expect(rows[1]).toHaveTextContent("Time in class 22 of 60 min");
      expect(rows[1]).toHaveTextContent("Partial");
      expect(rows[2]).toHaveTextContent("Present");
    });

    it("says so when no class has been tallied", () => {
      renderDetail();

      expect(within(stat("Attendance")).getByText("—")).toBeVisible();
      expect(
        screen.getByText(/No class has been tallied for Ada yet/),
      ).toBeVisible();
    });

    it("keeps the tallied figures and dashes only the average when no class is listed", () => {
      renderDetail(
        person(),
        attended([], { classes: 3, partial: 1, absent: 1 }, 60),
      );

      expect(within(stat("Attendance")).getByText("60%")).toBeVisible();
      expect(within(stat("Classes missed")).getByText("1")).toBeVisible();
      expect(within(stat("Avg time in class")).getByText("—")).toBeVisible();
      expect(screen.queryByText("NaN")).not.toBeInTheDocument();
      expect(
        screen.getByText(/classes behind these figures couldn.t be listed/),
      ).toBeVisible();
      expect(
        screen.queryByText(/No class has been tallied/),
      ).not.toBeInTheDocument();
    });

    it("shows dashes rather than wrong numbers when attendance can't be read", () => {
      renderDetail(person(), { kind: "unavailable" });

      for (const label of [
        "Attendance",
        "Avg time in class",
        "Classes missed",
      ]) {
        expect(within(stat(label)).getByText("—")).toBeVisible();
      }
      expect(
        screen.getByText(/couldn.t load this person.s attendance/),
      ).toBeVisible();
    });
  });
});
