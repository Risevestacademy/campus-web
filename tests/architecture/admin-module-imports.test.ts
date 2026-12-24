// @vitest-environment node

import typescriptParser from "@typescript-eslint/parser";
import { Linter } from "eslint";
import { describe, expect, it } from "vitest";

import adminModuleImports from "@/config/admin-module-imports.json";

const linter = new Linter();

function lintConfig(patterns: typeof adminModuleImports.moduleFiles) {
  return {
    languageOptions: {
      parser: typescriptParser,
      parserOptions: { sourceType: "module" },
    },
    rules: { "no-restricted-imports": ["error", { patterns }] },
  } satisfies Linter.Config;
}

function violations(
  patterns: typeof adminModuleImports.moduleFiles,
  from: string,
) {
  return linter
    .verify(`import { x } from "${from}";\nvoid x;`, lintConfig(patterns))
    .filter(({ ruleId }) => ruleId === "no-restricted-imports");
}

// A module's internals change without notice to the modules that use it, so
// they reach each other only through its index.ts.
describe("admin module imports", () => {
  describe("from a file inside a module's folder (features/admin/<module>/<folder>/)", () => {
    const patterns = adminModuleImports.moduleInternalFiles;

    it.each([
      "../../people/services/people-api.adapter",
      "../../catalogue/catalogue-presentation",
      "../../tracks/types/track.types",
    ])("rejects %s", (from) => {
      expect(violations(patterns, from)).toHaveLength(1);
    });

    it.each(["../../people", "../../record-problem", "../services/x", "./x"])(
      "allows %s",
      (from) => {
        expect(violations(patterns, from)).toHaveLength(0);
      },
    );
  });

  describe("from a file at a module's root (features/admin/<module>/)", () => {
    const patterns = adminModuleImports.moduleFiles;

    it("rejects ../cohorts/components/cohort-catalogue", () => {
      expect(
        violations(patterns, "../cohorts/components/cohort-catalogue"),
      ).toHaveLength(1);
    });

    it.each(["../cohorts", "../cohort-administration-href", "./services/x"])(
      "allows %s",
      (from) => {
        expect(violations(patterns, from)).toHaveLength(0);
      },
    );
  });
});
