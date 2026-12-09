import { act, render, screen, within } from "@testing-library/react";
import { http } from "msw";
import {
  afterAll,
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";

const mockApi = await vi.hoisted(async () => {
  const { startMockApi } = await import("@/tests/fixtures/mock-api");
  return startMockApi();
});
const API_ORIGIN = "https://api.example.test";
const FEEDBACK_URL = `${API_ORIGIN}/v1/feedback`;
const DASHBOARD_URL = `${API_ORIGIN}/v1/dashboard`;
const ONLINE_URL = "https://ws.example.test/admin/online";
const CLASSES_URL = `${API_ORIGIN}/v1/cohorts/c-1/attendance/classes`;
const NOW = Date.parse("2026-10-16T12:00:00.000Z");

vi.mock("next/headers", () => ({
  cookies: () => Promise.resolve({ get: () => undefined }),
  headers: () => Promise.resolve(new Headers()),
}));
vi.mock("server-only", () => ({}));

import { withQueryClient } from "@/tests/fixtures/query-client";

import { CohortAdministrationOverview } from "./cohort-administration-overview";

const ada = { id: "u-1", email: "ada@campus.local", displayName: "Ada" };

function item(id: string, type: string, minutesAgo: number) {
  return {
    id,
    type,
    title: `Title ${id}`,
    about: null,
    status: "open",
    submittedBy: ada,
    reportedUser: null,
    createdAt: new Date(NOW - minutesAgo * 60_000).toISOString(),
  };
}

type Open = Partial<Record<"report" | "bug" | "idea", [number, ...unknown[]]>>;

// Each kind: [total open, ...items newest first]. A kind left out has none.
function useOpenFeedback(open: Open) {
  mockApi.server.use(
    http.get(FEEDBACK_URL, ({ request }) => {
      const query = new URL(request.url).searchParams;
      const type = query.get("type") as keyof Open;
      expect(query.get("status")).toBe("open");
      expect(query.get("perPage")).toBe("1");
      const [total, ...items] = open[type] ?? [0];
      return Response.json({
        items: items.slice(0, 1),
        meta: { page: 1, perPage: 1, total, totalPages: total },
      });
    }),
  );
}

async function renderOverview(adminName?: string | null) {
  vi.stubEnv("API_BASE_URL", API_ORIGIN);
  render(
    withQueryClient(
      await CohortAdministrationOverview({ cohortId: "c-1", adminName }),
    ),
  );
}

function useDashboard(total: number, pendingInvites = 0) {
  mockApi.server.use(
    http.get(DASHBOARD_URL, ({ request }) => {
      expect(new URL(request.url).searchParams.get("cohortId")).toBe("c-1");
      return Response.json({
        members: {
          total,
          byRole: { student: total, professor: 0, mentor: 0, guest: 0 },
        },
        pendingInvites,
      });
    }),
  );
}

function aClass(expected: number, percentage: number, cancelled = false) {
  return {
    instanceId: `i-${expected}-${percentage}`,
    expected,
    percentage,
    startsAt: "2026-10-14T10:00:00.000Z",
    endsAt: "2026-10-14T11:00:00.000Z",
    cancelledAt: cancelled ? "2026-10-14T10:00:00.000Z" : null,
  };
}

function useClasses(items: unknown[]) {
  mockApi.server.use(
    http.get(CLASSES_URL, ({ request }) => {
      const query = new URL(request.url).searchParams;
      // The week the overview is about: Monday 12 to Monday 19 October.
      expect(Date.parse(query.get("from")!)).toBe(
        new Date(2026, 9, 12).getTime(),
      );
      expect(Date.parse(query.get("to")!)).toBe(
        new Date(2026, 9, 19).getTime(),
      );
      return Response.json({
        items,
        meta: { page: 1, perPage: 100, total: items.length, totalPages: 1 },
      });
    }),
  );
}

const ALL_KINDS: Open = {
  report: [3, item("r1", "report", 12), item("r2", "report", 90)],
  bug: [3, item("b1", "bug", 60)],
  idea: [1, item("i1", "idea", 24 * 60 * 2)],
};

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(NOW);
  // What a test does not set up is not answered.
  mockApi.server.use(
    http.get(DASHBOARD_URL, () => new Response(null, { status: 500 })),
    http.get(CLASSES_URL, () => new Response(null, { status: 500 })),
    http.get(ONLINE_URL, () => new Response(null, { status: 403 })),
  );
});

afterEach(() => {
  vi.useRealTimers();
  mockApi.reset();
  vi.unstubAllEnvs();
});
afterAll(() => mockApi.close());

describe("CohortAdministrationOverview", () => {
  it("greets the administrator by first name", async () => {
    useOpenFeedback(ALL_KINDS);
    await renderOverview("Jerry Okafor");

    expect(
      screen.getByRole("heading", {
        level: 1,
        name: /^(Good morning|Good afternoon|Good evening), Jerry$/,
      }),
    ).toBeVisible();
  });

  it("greets without a name when the account has none", async () => {
    useOpenFeedback(ALL_KINDS);
    await renderOverview(null);

    expect(
      screen.getByRole("heading", {
        level: 1,
        name: /^(Good morning|Good afternoon|Good evening)$/,
      }),
    ).toBeVisible();
  });

  it("shows the four headline figures without trend comparisons", async () => {
    useOpenFeedback(ALL_KINDS);
    await renderOverview("Jerry");

    for (const label of [
      "Online now",
      "Pending invites",
      "Attendance",
      "Needs review",
    ]) {
      expect(screen.getByText(label)).toBeVisible();
    }
    expect(screen.queryByText(/vs last/)).not.toBeInTheDocument();
  });

  it("counts every open report, bug and idea under Needs review", async () => {
    useOpenFeedback(ALL_KINDS);
    await renderOverview("Jerry");

    const card = screen.getByText("Needs review").closest("li")!;

    expect(within(card).getByText("7")).toBeVisible();
    expect(within(card).getByText("Reports: 3 · Feedback: 4")).toBeVisible();
  });

  it("shows zero when nothing is open", async () => {
    useOpenFeedback({});
    await renderOverview("Jerry");

    const card = screen.getByText("Needs review").closest("li")!;

    expect(within(card).getByText("0")).toBeVisible();
    expect(within(card).getByText("Reports: 0 · Feedback: 0")).toBeVisible();
  });

  it("shows dashes rather than wrong numbers when feedback can't be read", async () => {
    mockApi.server.use(
      http.get(FEEDBACK_URL, () => new Response(null, { status: 500 })),
    );
    await renderOverview("Jerry");

    const card = screen.getByText("Needs review").closest("li")!;

    expect(within(card).getByText("—")).toBeVisible();
    expect(within(card).getByText("Reports: — · Feedback: —")).toBeVisible();
    expect(
      screen.getByText("We couldn't load feedback right now."),
    ).toBeVisible();
  });

  it("lists the latest open report, bug and idea in that order", async () => {
    useOpenFeedback(ALL_KINDS);
    await renderOverview("Jerry");

    const attention = screen.getByRole("region", { name: "Needs attention" });
    const rows = within(attention).getAllByRole("listitem");

    expect(rows).toHaveLength(3);
    expect(rows[0]).toHaveTextContent("Title r1");
    expect(rows[0]).toHaveTextContent("12 min ago");
    expect(within(rows[0]!).getByRole("img", { name: "Report" })).toBeVisible();
    expect(rows[1]).toHaveTextContent("Title b1");
    expect(rows[1]).toHaveTextContent("1 h ago");
    expect(within(rows[1]!).getByRole("img", { name: "Bug" })).toBeVisible();
    expect(rows[2]).toHaveTextContent("Title i1");
    expect(rows[2]).toHaveTextContent("2 d ago");
    expect(within(rows[2]!).getByRole("img", { name: "Idea" })).toBeVisible();
    expect(attention).not.toHaveTextContent("Title r2");
  });

  it("sends each Review button to that item on the Feedback & reports page", async () => {
    useOpenFeedback(ALL_KINDS);
    await renderOverview("Jerry");

    expect(
      screen.getByRole("link", { name: "Review Title r1" }),
    ).toHaveAttribute("href", "/campus/c-1/feedback?tab=reports&item=r1");
    expect(
      screen.getByRole("link", { name: "Review Title b1" }),
    ).toHaveAttribute("href", "/campus/c-1/feedback?item=b1");
    expect(
      screen.getByRole("link", { name: "Review Title i1" }),
    ).toHaveAttribute("href", "/campus/c-1/feedback?item=i1");
  });

  it("leaves out a kind with nothing open", async () => {
    useOpenFeedback({ bug: [1, item("b1", "bug", 5)] });
    await renderOverview("Jerry");

    const attention = screen.getByRole("region", { name: "Needs attention" });

    expect(within(attention).getAllByRole("listitem")).toHaveLength(1);
    expect(attention).toHaveTextContent("Title b1");
  });

  it("says so when nothing needs attention", async () => {
    useOpenFeedback({});
    await renderOverview("Jerry");

    const attention = screen.getByRole("region", { name: "Needs attention" });

    expect(
      within(attention).getByText("Nothing needs attention right now."),
    ).toBeVisible();
    expect(within(attention).queryByRole("listitem")).not.toBeInTheDocument();
  });

  it("names this week on the period button", async () => {
    useOpenFeedback(ALL_KINDS);
    await renderOverview("Jerry");

    expect(
      screen.getByRole("button", { name: /This week · 12 Oct – 18 Oct/ }),
    ).toBeVisible();
  });

  it("says how many are enrolled in the cohort", async () => {
    useOpenFeedback(ALL_KINDS);
    useDashboard(214);
    mockApi.server.use(
      http.get(ONLINE_URL, () => Response.json({ online: 47 })),
    );
    await renderOverview("Jerry");

    const card = screen.getByText("Online now").closest("li")!;

    expect(await within(card).findByText("47")).toBeVisible();
    expect(within(card).getByText("of 214 enrolled")).toBeVisible();
  });

  it("shows who is online from world, for this cohort", async () => {
    useOpenFeedback(ALL_KINDS);
    mockApi.server.use(
      http.get(ONLINE_URL, ({ request }) => {
        expect(new URL(request.url).searchParams.get("cohortId")).toBe("c-1");
        return Response.json({ online: 47 });
      }),
    );
    await renderOverview("Jerry");

    const card = screen.getByText("Online now").closest("li")!;

    expect(await within(card).findByText("47")).toBeVisible();
  });

  it("shows a dash while world has not answered", async () => {
    useOpenFeedback(ALL_KINDS);
    await renderOverview("Jerry");

    const card = screen.getByText("Online now").closest("li")!;

    expect(within(card).getByText("—")).toBeVisible();
  });

  it("says so when world refuses, and stops asking", async () => {
    useOpenFeedback(ALL_KINDS);
    let asked = 0;
    mockApi.server.use(
      http.get(ONLINE_URL, () => {
        asked += 1;
        return new Response(null, { status: 403 });
      }),
    );
    await renderOverview("Jerry");

    const card = screen.getByText("Online now").closest("li")!;

    expect(
      await within(card).findByText("Couldn't load who is online"),
    ).toBeVisible();
    expect(within(card).getByText("—")).toBeVisible();
    // A minute on, a tab coming back into view does not ask a refused account
    // again.
    vi.setSystemTime(NOW + 60_000);
    await act(async () => {
      window.dispatchEvent(new Event("visibilitychange"));
      await new Promise((resolve) => setTimeout(resolve, 50));
    });
    expect(asked).toBe(1);
  });

  it("counts the invites still waiting for an answer", async () => {
    useOpenFeedback(ALL_KINDS);
    useDashboard(214, 7);
    await renderOverview("Jerry");

    const card = screen.getByText("Pending invites").closest("li")!;

    expect(within(card).getByText("7")).toBeVisible();
    expect(within(card).getByText("waiting for an answer")).toBeVisible();
  });

  it("does not claim a count when the dashboard can't be read", async () => {
    useOpenFeedback(ALL_KINDS);
    mockApi.server.use(
      http.get(DASHBOARD_URL, () => new Response(null, { status: 500 })),
      http.get(ONLINE_URL, () => Response.json({ online: 47 })),
    );
    await renderOverview("Jerry");

    const card = screen.getByText("Online now").closest("li")!;

    expect(await within(card).findByText("47")).toBeVisible();
    expect(within(card).getByText("in this cohort")).toBeVisible();
    expect(within(card).queryByText(/enrolled/)).not.toBeInTheDocument();
    const invites = screen.getByText("Pending invites").closest("li")!;
    expect(within(invites).getByText("Couldn't load invites")).toBeVisible();
  });

  it("shows the week's attendance from its classes", async () => {
    useOpenFeedback(ALL_KINDS);
    // How classes are weighed is covered by the view service's tests.
    useClasses([aClass(20, 90), aClass(10, 60), aClass(50, 5, true)]);
    await renderOverview("Jerry");

    const card = screen.getByText("Attendance").closest("li")!;

    expect(within(card).getByText("80%")).toBeVisible();
    expect(within(card).getByText("avg this week · 2 classes")).toBeVisible();
  });

  it("says so when no class has finished this week", async () => {
    useOpenFeedback(ALL_KINDS);
    useClasses([]);
    await renderOverview("Jerry");

    const card = screen.getByText("Attendance").closest("li")!;

    expect(within(card).getByText("—")).toBeVisible();
    expect(
      within(card).getByText("No classes finished this week"),
    ).toBeVisible();
  });

  it("shows a dash rather than a number when attendance can't be read", async () => {
    useOpenFeedback(ALL_KINDS);
    mockApi.server.use(
      http.get(CLASSES_URL, () => new Response(null, { status: 500 })),
    );
    await renderOverview("Jerry");

    const card = screen.getByText("Attendance").closest("li")!;

    expect(within(card).getByText("—")).toBeVisible();
    expect(within(card).getByText("Couldn't load this week")).toBeVisible();
  });

  it("leaves out the campus analytics panels", async () => {
    useOpenFeedback(ALL_KINDS);
    await renderOverview("Jerry");

    for (const name of [
      "Campus right now",
      "Attendance and participation",
      "When campus is busiest",
      "Attendance by track",
    ]) {
      expect(screen.queryByText(name)).not.toBeInTheDocument();
    }
  });

  it("links to the Active Campus and the Programme Tracks page", async () => {
    useOpenFeedback(ALL_KINDS);
    await renderOverview("Jerry");

    expect(screen.getByRole("link", { name: "Open campus" })).toHaveAttribute(
      "href",
      "/campus/c-1",
    );
    expect(
      screen.getByRole("link", { name: /Programme Tracks/ }),
    ).toHaveAttribute("href", "/campus/c-1/tracks");
  });
});
