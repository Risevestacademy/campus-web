// @vitest-environment node

import { http, HttpResponse } from "msw";
import { afterAll, afterEach, describe, expect, it, vi } from "vitest";

import { createApiClient } from "@/core/api/client";

import { readPersonAttendance } from "./person-attendance.adapter";

const mockApi = await vi.hoisted(async () => {
  const { startMockApi } = await import("@/tests/fixtures/mock-api");
  return startMockApi();
});
const API_ORIGIN = "https://api.example.test";
const URL_OF = `${API_ORIGIN}/v1/cohorts/c-1/attendance/students/u-1`;
const api = createApiClient({ baseUrl: API_ORIGIN });

const RUN = {
  id: "r-1",
  userId: "u-1",
  instanceId: "i-1",
  roomLinkId: "l-1",
  title: "Design Foundations",
  audience: "cohort",
  startsAt: "2026-09-30T14:00:00.000Z",
  endsAt: "2026-09-30T15:00:00.000Z",
  presentSeconds: 2700,
  percentage: 75,
  status: "present",
  source: "derived",
};

afterEach(() => mockApi.reset());
afterAll(() => mockApi.close());

describe("readPersonAttendance", () => {
  it("reads the person's classes and keeps only what the page shows", async () => {
    mockApi.server.use(
      http.get(URL_OF, () =>
        HttpResponse.json({
          userId: "u-1",
          classes: 1,
          present: 1,
          partial: 0,
          absent: 0,
          percentage: 75,
          runs: [RUN],
        }),
      ),
    );

    expect(await readPersonAttendance(api, "c-1", "u-1")).toEqual({
      kind: "loaded",
      attendance: {
        classes: 1,
        present: 1,
        partial: 0,
        absent: 0,
        percentage: 75,
        runs: [
          {
            id: "r-1",
            title: "Design Foundations",
            startsAt: "2026-09-30T14:00:00.000Z",
            endsAt: "2026-09-30T15:00:00.000Z",
            presentSeconds: 2700,
            status: "present",
          },
        ],
      },
    });
  });

  it.each([
    ["a refusal", () => new Response(null, { status: 403 })],
    ["a server error", () => new Response(null, { status: 500 })],
    ["an answer of the wrong shape", () => HttpResponse.json({ classes: "3" })],
    [
      "a status it does not know",
      () =>
        HttpResponse.json({
          classes: 1,
          present: 0,
          partial: 0,
          absent: 0,
          percentage: 0,
          runs: [{ ...RUN, status: "late" }],
        }),
    ],
    ["a network failure", () => HttpResponse.error()],
  ])("is unavailable for %s", async (_name, answer) => {
    mockApi.server.use(http.get(URL_OF, answer));

    expect(await readPersonAttendance(api, "c-1", "u-1")).toEqual({
      kind: "unavailable",
    });
  });
});
