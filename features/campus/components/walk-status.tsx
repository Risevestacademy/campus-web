"use client";

import { FootprintsIcon } from "@phosphor-icons/react/dist/ssr/Footprints";
import { useState } from "react";
import { useStore } from "zustand";

import { presenceFor } from "@/core/presence";
import { movementFor } from "@/core/realtime";
import { keepFocus } from "@/shared/lib/keep-focus";
import { Button } from "@/shared/ui/button";

type WalkStatusViewProps = Readonly<{
  hint?: string;
  // False when nothing was sent, so Stop stays pressable for another try.
  onStop: () => boolean;
}>;

export function WalkStatusView({ hint, onStop }: WalkStatusViewProps) {
  const [stopping, setStopping] = useState(false);

  function stop() {
    if (!stopping && onStop()) setStopping(true);
  }

  return (
    <div className="bg-background flex items-center gap-2 rounded-2xl py-2 pr-2 pl-2.5 text-sm">
      <FootprintsIcon aria-hidden className="text-primary size-4 shrink-0" />
      <p className="grid">
        <span className="font-medium">Walking</span>
        {hint && (
          <span className="text-foreground-secondary -mt-px text-xs">
            {hint}
          </span>
        )}
      </p>
      <Button
        type="button"
        size="xs"
        variant="outline"
        className="relative ml-auto after:absolute after:-inset-1 aria-disabled:cursor-not-allowed aria-disabled:opacity-50"
        // Not `disabled`: its pointer-events-none lets a second tap land on
        // the row, which takes focus from the canvas and stops Arrow keys.
        aria-disabled={stopping}
        onClick={stop}
        onMouseDown={keepFocus}
        aria-label="Stop walking"
      >
        Stop
      </Button>
    </div>
  );
}

// Unmounts when the walk ends, which resets a Stop already sent.
export function WalkStatus({
  cohortId,
  hint,
}: Readonly<{ cohortId: string; hint?: string }>) {
  const walking = useStore(presenceFor(cohortId), (state) => state.walking);

  return (
    <div role="status" className="empty:hidden">
      {walking && (
        <WalkStatusView
          hint={hint}
          onStop={() => movementFor(cohortId).sendStopWalking()}
        />
      )}
    </div>
  );
}
