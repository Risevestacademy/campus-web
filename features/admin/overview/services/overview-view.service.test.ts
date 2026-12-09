import { describe, expect, it } from "vitest";

import type { AttendanceClass } from "../types/overview.types";
import {
  attendanceOf,
  attendanceStat,
  invitesStat,
} from "./overview-view.service";

const HOUR = 3_600_000;
const START = Date.parse("2026-10-14T10:00:00.000Z");

function run(
  expected: number,
  percentage: number,
  options: { hours?: number; cancelled?: boolean } = {},
): AttendanceClass {
  return {
    expected,
    percentage,
    startsAt: new Date(START).toISOString(),
    endsAt: new Date(START + (options.hours ?? 1) * HOUR).toISOString(),
    cancelledAt: options.cancelled ? "2026-10-14T09:00:00.000Z" : null,
  };
}

describe("attendanceOf", () => {
  it("weighs each class by the students expected at it", () => {
    expect(attendanceOf([run(20, 90), run(10, 60)])).toEqual({
      classes: 2,
      percentage: 80,
    });
  });

  it("weighs a longer class for more, as the percentage is a share of its length", () => {
    // (10 × 1 × 100 + 10 × 3 × 60) / (10 × 1 + 10 × 3) = 70
    expect(attendanceOf([run(10, 100), run(10, 60, { hours: 3 })])).toEqual({
      classes: 2,
      percentage: 70,
    });
  });

  it("leaves out a cancelled class and one nobody was expected at", () => {
    expect(
      attendanceOf([run(10, 70), run(40, 0, { cancelled: true }), run(0, 100)]),
    ).toEqual({ classes: 1, percentage: 70 });
  });

  it("counts a class whose cancelledAt is left out as held", () => {
    const { cancelledAt: _left, ...held } = run(10, 70);

    expect(attendanceOf([held])).toEqual({ classes: 1, percentage: 70 });
  });

  it("has no figure when there is no class to average", () => {
    expect(attendanceOf([])).toEqual({ classes: 0, percentage: undefined });
  });
});

describe("attendanceStat", () => {
  it("shows the average and how many classes it covers", () => {
    expect(
      attendanceStat({ kind: "loaded", classes: 1, percentage: 80 }),
    ).toMatchObject({ value: "80%", caption: "avg this week · 1 class" });
    expect(
      attendanceStat({ kind: "loaded", classes: 3, percentage: 80 }),
    ).toMatchObject({ caption: "avg this week · 3 classes" });
  });

  it("says why there is no figure", () => {
    expect(
      attendanceStat({ kind: "loaded", classes: 0, percentage: undefined }),
    ).toMatchObject({ value: "—", caption: "No classes finished this week" });
    expect(attendanceStat({ kind: "unavailable" })).toMatchObject({
      value: "—",
      caption: "Couldn't load this week",
    });
  });
});

describe("invitesStat", () => {
  it("counts the invites waiting, or says it can't", () => {
    expect(
      invitesStat({ kind: "loaded", enrolled: 214, pendingInvites: 7 }),
    ).toMatchObject({ value: "7", caption: "waiting for an answer" });
    expect(invitesStat({ kind: "unavailable" })).toMatchObject({
      value: "—",
      caption: "Couldn't load invites",
    });
  });
});
