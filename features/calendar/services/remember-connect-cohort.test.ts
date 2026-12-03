import { afterEach, describe, expect, it, vi } from "vitest";

import { rememberConnectCohort } from "./remember-connect-cohort";

afterEach(() => {
  vi.restoreAllMocks();
});

function written(pathname: string) {
  const set = vi.spyOn(document, "cookie", "set");
  rememberConnectCohort(pathname);
  return set.mock.calls.map(([value]) => value);
}

describe("rememberConnectCohort", () => {
  it.each(["/campus/c-1", "/campus/c-1/calendar", "/campus/c-1/people/u-2"])(
    "keeps only the cohort of %s, for a short while",
    (pathname) => {
      expect(written(pathname)).toEqual([
        "campus_calendar_cohort=c-1; Path=/campus; Max-Age=600; SameSite=Lax",
      ]);
    },
  );

  it.each(["/campus", "/invitation/c-1", "/campus/a%3Bb", "/"])(
    "keeps nothing from %s",
    (pathname) => {
      expect(written(pathname)).toEqual([]);
    },
  );
});
