// @vitest-environment node

import { http, HttpResponse } from "msw";
import { afterAll, afterEach, describe, expect, it, vi } from "vitest";

import { createApiClient } from "@/core/api/client";

import { requestRecording } from "./recording-api.adapter";

const mockApi = await vi.hoisted(async () => {
  const { startMockApi } = await import("@/tests/fixtures/mock-api");
  return startMockApi();
});
const API_ORIGIN = "https://api.example.test";
const COHORT = "c-1";
const SPACE = "7c2f0a64-93d1-4a52-a5d7-0b6c9f4c2e11";
const RECORDING_URL = `${API_ORIGIN}/v1/cohorts/${COHORT}/spaces/${SPACE}/recording`;
const api = createApiClient({ baseUrl: API_ORIGIN });
const space = { cohortId: COHORT, spaceId: SPACE };

afterEach(() => mockApi.reset());
afterAll(() => mockApi.close());

describe("requestRecording", () => {
  it.each([
    ["start", "POST", 201],
    ["stop", "DELETE", 200],
  ] as const)(
    "sends a %s as a %s to the space's recording",
    async (action, method, status) => {
      const methods: string[] = [];
      mockApi.server.use(
        http.all(RECORDING_URL, ({ request }) => {
          methods.push(request.method);
          return HttpResponse.json({}, { status });
        }),
      );

      await expect(requestRecording(api, { action, ...space })).resolves.toBe(
        "accepted",
      );
      expect(methods).toEqual([method]);
    },
  );

  it.each([
    [401, "signed-out"],
    [403, "not-allowed"],
    [404, "not-found"],
    [409, "busy"],
    [503, "unavailable"],
  ] as const)("answers a %s as %s", async (status, outcome) => {
    mockApi.server.use(
      http.all(RECORDING_URL, () =>
        HttpResponse.json({ error: { code: "CONFLICT" } }, { status }),
      ),
    );

    await expect(
      requestRecording(api, { action: "start", ...space }),
    ).resolves.toBe(outcome);
  });

  it("answers unavailable when the connection drops", async () => {
    mockApi.server.use(http.all(RECORDING_URL, () => HttpResponse.error()));

    await expect(
      requestRecording(api, { action: "start", ...space }),
    ).resolves.toBe("unavailable");
  });
});
