// @vitest-environment node

import { type Dirent, existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";

import { describe, expect, it } from "vitest";

const PROJECT_ROOT = path.resolve(import.meta.dirname, "../../..");
const COHORT_ROUTES = path.join(PROJECT_ROOT, "app/campus/[id]");
const PRE_JOIN = "join";
const MAP_ROUTES = "(active-campus)";
// cohort-shell.integration.test.tsx proves CohortShell sits behind PresenceSessionGate.
const JOIN_GATE = /<(?:CohortShell|PresenceSessionGate)\b/;
const PRESENCE_DOCK = /<PresenceDock\b/;
const CAMPUS_WORLD = /["']@\/features\/campus-world["']/;

function joinedRouteDirectories(): string[] {
  return readdirSync(COHORT_ROUTES, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && entry.name !== PRE_JOIN)
    .map((entry) => entry.name)
    .sort();
}

function layoutSource(directory: string): string {
  const layout = path.join(COHORT_ROUTES, directory, "layout.tsx");
  return existsSync(layout) ? readFileSync(layout, "utf8") : "";
}

function isSource(entry: Dirent): boolean {
  return (
    entry.isFile() &&
    /\.tsx?$/.test(entry.name) &&
    !/\.test\.tsx?$/.test(entry.name)
  );
}

function sourcesIn(directory: string, recursive: boolean): string[] {
  return readdirSync(directory, { recursive, withFileTypes: true })
    .filter(isSource)
    .map((entry) =>
      readFileSync(path.join(entry.parentPath, entry.name), "utf8"),
    );
}

// Every group also renders the files beside it, such as the cohort shell.
function routeSources(directory: string): string[] {
  return [
    ...sourcesIn(COHORT_ROUTES, false),
    ...sourcesIn(path.join(COHORT_ROUTES, directory), true),
  ];
}

describe("Presence Session routes (required threshold: every cohort page)", () => {
  it("has no cohort page outside a gated route group", () => {
    expect(existsSync(path.join(COHORT_ROUTES, "page.tsx"))).toBe(false);
  });

  it("gates every joined route group behind Join", () => {
    const ungated = joinedRouteDirectories().filter(
      (directory) => !JOIN_GATE.test(layoutSource(directory)),
    );

    expect(ungated).toEqual([]);
  });

  it("shows the Presence Dock on every joined page that is not the map", () => {
    const withoutDock = joinedRouteDirectories()
      .filter((directory) => directory !== MAP_ROUTES)
      .filter((directory) => !PRESENCE_DOCK.test(layoutSource(directory)));

    expect(withoutDock).toEqual([]);
  });

  it("keeps map code off every page that is not the map", () => {
    const loadingMap = joinedRouteDirectories()
      .filter((directory) => directory !== MAP_ROUTES)
      .filter((directory) =>
        routeSources(directory).some((source) => CAMPUS_WORLD.test(source)),
      );

    expect(loadingMap).toEqual([]);
  });
});
