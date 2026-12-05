import { act, fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { movementFor } from "@/core/realtime";
import { applyFrame, seedPresence } from "@/tests/fixtures/nearby-presence";
import { serverFrames } from "@/tests/fixtures/world-frames";

import { WalkStatus } from "./walk-status";

let nextCohort = 0;

// Presence and the movement channel keep one store per cohort for the file.
function newCohort() {
  const cohortId = `walk-${nextCohort++}`;
  const send = vi.fn(() => true);
  const movement = movementFor(cohortId);
  movement.bind(send);
  seedPresence(cohortId);
  render(<WalkStatus cohortId={cohortId} />);
  return { cohortId, movement, send };
}

function makeReady(movement: ReturnType<typeof movementFor>) {
  movement.apply(serverFrames.welcome);
  movement.apply(serverFrames.snapshot);
}

function walk(cohortId: string) {
  act(() => applyFrame(cohortId, serverFrames.walking));
}

const stopButton = () => screen.queryByRole("button", { name: "Stop walking" });

describe("WalkStatus", () => {
  it("shows Stop only while the member's own walk is going", () => {
    const { cohortId } = newCohort();
    expect(stopButton()).not.toBeInTheDocument();

    walk(cohortId);
    expect(stopButton()).toBeInTheDocument();

    act(() =>
      applyFrame(cohortId, { ...serverFrames.walkEnded, reason: "stopped" }),
    );
    expect(stopButton()).not.toBeInTheDocument();
  });

  it("sends stopWalking once, however often Stop is pressed", () => {
    const { cohortId, movement, send } = newCohort();
    makeReady(movement);
    walk(cohortId);

    fireEvent.click(stopButton()!);
    fireEvent.click(stopButton()!);

    expect(send).toHaveBeenCalledExactlyOnceWith({ type: "stopWalking" });
  });

  it("keeps Stop pressable when world is not ready yet, so a later press is sent", () => {
    const { cohortId, movement, send } = newCohort();
    walk(cohortId);

    fireEvent.click(stopButton()!);
    expect(send).not.toHaveBeenCalled();

    makeReady(movement);
    fireEvent.click(stopButton()!);
    expect(send).toHaveBeenCalledExactlyOnceWith({ type: "stopWalking" });
  });
});
