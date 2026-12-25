// @vitest-environment node

import { readFileSync } from "node:fs";
import { readdir } from "node:fs/promises";
import path from "node:path";

import { describe, expect, it } from "vitest";

const PROJECT_ROOT = path.resolve(import.meta.dirname, "../..");
const SOURCE_ROOTS = ["app", "config", "core", "features", "shared", "tests"];

const TEST_FILE = /\.test\.tsx?$/;
const SLOWER_LANE = /\.(?:integration|eval)\.test\.tsx?$/;
// An import of what answers the network in a test: MSW, the fixtures built on
// it, and the fixture that drives the real PostHog SDK.
const NETWORK_STAND_IN =
  /(?:\bfrom\s+|\bimport\s*\(?\s*)["'](?:msw(?:\/[\w-]+)?|@\/tests\/fixtures\/(?:mock-api|mock-world|real-posthog))["']/;

// Why a file is in the wrong lane, or undefined when it is in the right one.
// `pnpm test` stays fast only while the unit lane holds neither kind.
function laneProblem(file: string, source: string): string | undefined {
  if (!TEST_FILE.test(file) || SLOWER_LANE.test(file)) return undefined;
  if (file.startsWith("app/")) {
    return "renders a page, layout or route from app/";
  }
  if (NETWORK_STAND_IN.test(source)) return "answers the network with MSW";
  return undefined;
}

async function testFilesUnder(root: string): Promise<string[]> {
  const entries = await readdir(path.join(PROJECT_ROOT, root), {
    recursive: true,
    withFileTypes: true,
  });
  return entries
    .filter((entry) => entry.isFile() && TEST_FILE.test(entry.name))
    .map((entry) =>
      path
        .relative(PROJECT_ROOT, path.join(entry.parentPath, entry.name))
        .split(path.sep)
        .join("/"),
    );
}

const EVAL_FILE = /\.eval\.test\.tsx?$/;
const DOMAIN_FOLDER = /^tests\/evals\/([a-z0-9-]+)\/[^/]+$/;

// `pnpm eval <domain>` is a plain Vitest filter: it runs every eval whose path
// contains the word. A domain is a folder, so its name must appear in no other
// folder's paths.
function evalProblems(files: string[]): string[] {
  const evals = files.filter((file) => EVAL_FILE.test(file));
  const loose = evals.filter((file) => !DOMAIN_FOLDER.test(file));
  const domains = new Set(
    evals.flatMap((file) => DOMAIN_FOLDER.exec(file)?.[1] ?? []),
  );
  const shadowed = [...domains].flatMap((domain) =>
    evals
      .filter(
        (file) =>
          file.includes(domain) && !file.startsWith(`tests/evals/${domain}/`),
      )
      .map((file) => `${file}: also runs under "pnpm eval ${domain}"`),
  );

  return [
    ...loose.map((file) => `${file}: belongs in tests/evals/<domain>/`),
    ...shadowed,
  ];
}

describe("test lanes", () => {
  it("keeps every unit test free of MSW and of app/ compositions", async () => {
    const files = [
      "proxy.test.ts",
      ...(await Promise.all(SOURCE_ROOTS.map(testFilesUnder))).flat(),
    ];

    const misplaced = files.flatMap((file) => {
      const source = readFileSync(path.join(PROJECT_ROOT, file), "utf8");
      const problem = laneProblem(file, source);
      return problem ? [`${file}: ${problem}; name it *.integration.test`] : [];
    });

    expect(misplaced).toEqual([]);
  });

  it("keeps every eval in one domain folder that pnpm eval can select alone", async () => {
    const files = (await Promise.all(SOURCE_ROOTS.map(testFilesUnder))).flat();

    expect(evalProblems(files)).toEqual([]);
  });

  it.each([
    [["tests/evals/loose.eval.test.ts"], "an eval outside a domain folder"],
    [["core/analytics/contract.eval.test.ts"], "an eval beside its code"],
    [
      [
        "tests/evals/presence/presence.eval.test.ts",
        "tests/evals/presence-tab/presence-tab.eval.test.ts",
      ],
      "a domain whose name is inside another's",
    ],
    [
      [
        "tests/evals/admin/admin-layout.eval.test.tsx",
        "tests/evals/meeting/admin-broadcast.eval.test.ts",
      ],
      "a file named after another domain",
    ],
  ])("reports %j as %s", (files) => {
    expect(evalProblems(files)).not.toEqual([]);
  });

  const importing = (specifier: string) => `import x from "${specifier}";`;
  const loading = (specifier: string) => `await import("${specifier}");`;

  it.each([
    ["features/x/thing.test.tsx", importing("msw")],
    ["features/x/thing.test.ts", importing("msw/node")],
    ["features/x/thing.test.tsx", loading("@/tests/fixtures/mock-api")],
    ["core/x/thing.test.ts", importing("@/tests/fixtures/mock-world")],
    ["tests/x/thing.test.ts", importing("@/tests/fixtures/real-posthog")],
    ["app/campus/page.test.tsx", importing("./page")],
  ])("sends %s out of the unit lane for %s", (file, source) => {
    expect(laneProblem(file, source)).toBeDefined();
  });

  it.each([
    ["features/x/thing.test.ts", importing("./parse")],
    ["features/x/thing.test.ts", 'const library = "msw";'],
    ["features/x/thing.integration.test.tsx", importing("msw")],
    ["tests/evals/x.eval.test.ts", importing("msw")],
    ["app/campus/page.integration.test.tsx", importing("./page")],
    ["features/x/msw-notes.ts", importing("msw")],
  ])("leaves %s where it is for %s", (file, source) => {
    expect(laneProblem(file, source)).toBeUndefined();
  });
});
