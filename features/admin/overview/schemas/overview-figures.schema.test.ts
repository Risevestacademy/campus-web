import { describe, expect, it } from "vitest";

import { parseAttendanceClasses } from "./overview-figures.schema";

const WINDOW = {
  startsAt: "2026-10-14T10:00:00.000Z",
  endsAt: "2026-10-14T11:00:00.000Z",
};

describe("parseAttendanceClasses", () => {
  it("reads a class whose cancelledAt is left out", () => {
    expect(
      parseAttendanceClasses({
        items: [{ expected: 10, percentage: 70, ...WINDOW }],
      }),
    ).toEqual([{ expected: 10, percentage: 70, ...WINDOW }]);
  });

  it("reads a class that was cancelled, and times with an offset", () => {
    const classes = parseAttendanceClasses({
      items: [
        {
          expected: 10,
          percentage: 0,
          cancelledAt: "2026-10-14T10:00:00+01:00",
          startsAt: "2026-10-14T11:00:00+01:00",
          endsAt: "2026-10-14T12:00:00+01:00",
        },
      ],
    });

    expect(classes).toHaveLength(1);
  });

  it.each([
    ["a percentage over 100", { expected: 1, percentage: 101, ...WINDOW }],
    ["no times", { expected: 1, percentage: 50 }],
    ["a negative expected", { expected: -1, percentage: 50, ...WINDOW }],
  ])("rejects %s", (_name, item) => {
    expect(parseAttendanceClasses({ items: [item] })).toBeUndefined();
  });
});
