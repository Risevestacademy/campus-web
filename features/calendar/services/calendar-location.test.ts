import { describe, expect, it } from "vitest";

import { anchorOf, searchFor } from "./calendar-location";

describe("searchFor", () => {
  it("leaves the address bare for the usual place", () => {
    expect(searchFor({ view: "week", anchor: null })).toBe("");
  });

  it("names a view and a day when they are not the usual", () => {
    expect(searchFor({ view: "month", anchor: new Date(2026, 9, 1) })).toBe(
      "?view=month&date=2026-10-01",
    );
    expect(searchFor({ view: "week", anchor: new Date(2026, 9, 1) })).toBe(
      "?date=2026-10-01",
    );
    expect(searchFor({ view: "day", anchor: null })).toBe("?view=day");
  });

  it("replaces the old place and keeps every other parameter", () => {
    const current = new URLSearchParams(
      "calendar=connected&view=day&date=2026-01-01",
    );

    expect(searchFor({ view: "week", anchor: null }, current)).toBe(
      "?calendar=connected",
    );
    expect(
      searchFor({ view: "month", anchor: new Date(2026, 9, 1) }, current),
    ).toBe("?calendar=connected&view=month&date=2026-10-01");
  });

  it("does not change the address it was given", () => {
    const current = new URLSearchParams("view=day");

    searchFor({ view: "week", anchor: null }, current);

    expect(current.toString()).toBe("view=day");
  });
});

describe("anchorOf", () => {
  it("is the day named, or the day it is when none is", () => {
    const now = new Date(2026, 8, 30, 15, 20);

    expect(
      anchorOf({ view: "week", anchor: new Date(2026, 9, 1) }, now),
    ).toEqual(new Date(2026, 9, 1));
    expect(anchorOf({ view: "week", anchor: null }, now)).toEqual(
      new Date(2026, 8, 30),
    );
  });
});
