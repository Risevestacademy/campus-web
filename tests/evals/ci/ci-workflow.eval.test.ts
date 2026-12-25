// @vitest-environment node

import { readFile } from "node:fs/promises";

import { describe, expect, it } from "vitest";

const CI_WORKFLOW = new URL(
  "../../../.github/workflows/ci.yml",
  import.meta.url,
);
const PACKAGE_JSON = new URL("../../../package.json", import.meta.url);

function findCommand(job: string, command: string): number {
  const position = job.indexOf(command);

  if (position === -1) {
    throw new Error(`CI command not found: ${command}`);
  }

  return position;
}

describe("CI workflow eval (required threshold: 4/4)", () => {
  it("reruns CI when a draft pull request becomes ready for Factory review", async () => {
    const workflow = await readFile(CI_WORKFLOW, "utf8");
    const pullRequestStart = findCommand(workflow, "\n  pull_request:\n");
    const pushStart = findCommand(workflow, "\n  push:\n");

    expect(workflow.slice(pullRequestStart, pushStart)).toContain(
      "ready_for_review",
    );
  });

  // A lane left out of either gate stops running without anything going red.
  it("runs the unit, integration and eval lanes in CI and in pnpm check", async () => {
    const workflow = await readFile(CI_WORKFLOW, "utf8");
    const { scripts = {} } = JSON.parse(
      await readFile(PACKAGE_JSON, "utf8"),
    ) as { scripts?: Record<string, string> };
    const buildJob = workflow.slice(0, findCommand(workflow, "\n  e2e:\n"));

    for (const command of ["pnpm test", "pnpm test:integration", "pnpm eval"]) {
      expect(buildJob).toContain(`run: ${command}\n`);
    }
    expect(scripts.check).toContain("pnpm test:all");
    for (const lane of ["unit", "integration", "eval"]) {
      expect(scripts["test:all"]).toContain(`--project=${lane}`);
    }
  });

  it("keeps Storybook verification as tests followed by a static build", async () => {
    const { scripts = {} } = JSON.parse(
      await readFile(PACKAGE_JSON, "utf8"),
    ) as { scripts?: Record<string, string> };
    const check = scripts.check ?? "";

    expect(check).toContain("pnpm test:storybook && pnpm storybook:build");
  });

  it("runs Storybook after either Chromium setup path and before Playwright E2E", async () => {
    const workflow = await readFile(CI_WORKFLOW, "utf8");
    const endToEndJobStart = workflow.indexOf("\n  e2e:\n");

    expect(endToEndJobStart).toBeGreaterThan(-1);

    const endToEndJob = workflow.slice(endToEndJobStart);
    const browserInstall = findCommand(
      endToEndJob,
      "pnpm exec playwright install --with-deps chromium",
    );
    const systemDependencies = findCommand(
      endToEndJob,
      "pnpm exec playwright install-deps chromium",
    );
    const storybookTests = findCommand(endToEndJob, "pnpm test:storybook");
    const storybookBuild = findCommand(endToEndJob, "pnpm storybook:build");
    const endToEnd = findCommand(
      endToEndJob,
      "pnpm exec playwright test --project=chromium",
    );

    expect(storybookTests).toBeGreaterThan(
      Math.max(browserInstall, systemDependencies),
    );
    expect(storybookBuild).toBeGreaterThan(storybookTests);
    expect(storybookBuild).toBeLessThan(endToEnd);
  });
});
