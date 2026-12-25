import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderHook, waitFor } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import type { ReactNode } from "react";
import { afterAll, afterEach, describe, expect, it, vi } from "vitest";

import { TEST_ORIGIN } from "@/tests/fixtures/mock-api";

import { useCohortProfiles } from "./use-cohort-profiles";

const mockApi = await vi.hoisted(async () => {
  const { startMockApi } = await import("@/tests/fixtures/mock-api");
  return startMockApi();
});

afterEach(() => mockApi.reset());
afterAll(() => mockApi.close());

describe("useCohortProfiles", () => {
  it("makes one request for every reader of a cohort", async () => {
    mockApi.server.use(
      http.get(`${TEST_ORIGIN}/api/v1/cohorts/c-1/profiles`, () =>
        HttpResponse.json([{ id: "ada", displayName: "Ada" }]),
      ),
    );
    const client = new QueryClient();
    const wrapper = ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
    );

    const { result } = renderHook(
      () => [useCohortProfiles("c-1"), useCohortProfiles("c-1")],
      { wrapper },
    );

    await waitFor(() =>
      expect(result.current.map((query) => query.data)).toStrictEqual([
        { kind: "loaded", people: [{ id: "ada", displayName: "Ada" }] },
        { kind: "loaded", people: [{ id: "ada", displayName: "Ada" }] },
      ]),
    );
    expect(mockApi.requests).toHaveLength(1);
  });
});
