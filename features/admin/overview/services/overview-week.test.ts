import { describe, expect, it } from "vitest";

import { weekOf } from "./overview-week";

describe("weekOf", () => {
  it.each([
    [new Date(2026, 9, 12, 0, 0), "Monday"],
    [new Date(2026, 9, 14, 15, 30), "midweek"],
    [new Date(2026, 9, 18, 23, 59), "Sunday night"],
  ])("runs Monday to Monday around %s (%s)", (now) => {
    const { from, to, label } = weekOf(now);

    expect(from).toEqual(new Date(2026, 9, 12));
    expect(to).toEqual(new Date(2026, 9, 19));
    expect(label).toBe("This week · 12 Oct – 18 Oct");
  });

  it("crosses a month and a year", () => {
    const { from, to, label } = weekOf(new Date(2026, 11, 31));

    expect(from).toEqual(new Date(2026, 11, 28));
    expect(to).toEqual(new Date(2027, 0, 4));
    expect(label).toBe("This week · 28 Dec – 3 Jan");
  });
});
