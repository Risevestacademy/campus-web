import { onTestFinished, vi } from "vitest";

// Stops Date.now for the rest of the test and leaves timers real, so a budget
// that refills with time cannot refill because the machine is slow.
export function freezeDate(): void {
  vi.useFakeTimers({ toFake: ["Date"] });
  onTestFinished(() => {
    vi.useRealTimers();
  });
}
