import { describe, expect, it } from "vitest";

import type { UploadProblem } from "./types";
import { uploadProblemMessage } from "./upload-problem-message";

const PICTURE = { noun: "picture", formats: "a JPEG, PNG or WebP picture" };

describe("uploadProblemMessage", () => {
  it.each<[UploadProblem, string | undefined]>([
    [
      { kind: "type-not-allowed", allowed: ["image/png"] },
      "That picture's format isn't supported. Choose a JPEG, PNG or WebP picture.",
    ],
    [
      { kind: "too-large", maxBytes: 2_097_152 },
      "That picture is over 2 MB. Choose a smaller one.",
    ],
    [
      { kind: "too-large", maxBytes: 0 },
      "That picture is too big. Choose a smaller one.",
    ],
    [
      { kind: "rate-limited" },
      "You've uploaded a lot just now. Wait a few minutes and try again.",
    ],
    [
      { kind: "unavailable" },
      "We couldn't upload your picture. Check your connection and try again.",
    ],
    [{ kind: "signed-out" }, undefined],
    [{ kind: "cancelled" }, undefined],
  ])("words %o", (problem, message) => {
    expect(uploadProblemMessage(problem, PICTURE)).toBe(message);
  });
});
