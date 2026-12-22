import type { UploadProblem } from "./types";
import { wholeMegabytes } from "./whole-megabytes";

interface UploadWording {
  // "file", "picture"
  noun: string;
  // "a JPEG, PNG or WebP picture"
  formats: string;
}

// Signing out and cancelling say nothing: one leaves the page, the other was
// asked for.
export function uploadProblemMessage(
  problem: UploadProblem,
  { noun, formats }: UploadWording,
): string | undefined {
  switch (problem.kind) {
    case "type-not-allowed":
      return `That ${noun}'s format isn't supported. Choose ${formats}.`;
    case "too-large":
      return problem.maxBytes
        ? `That ${noun} is over ${wholeMegabytes(problem.maxBytes)}. Choose a smaller one.`
        : `That ${noun} is too big. Choose a smaller one.`;
    case "rate-limited":
      return "You've uploaded a lot just now. Wait a few minutes and try again.";
    case "unavailable":
      return `We couldn't upload your ${noun}. Check your connection and try again.`;
    case "signed-out":
    case "cancelled":
      return undefined;
  }
}
