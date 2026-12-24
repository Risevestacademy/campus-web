"use client";

import { FootprintsIcon } from "@phosphor-icons/react/dist/ssr/Footprints";
import { useState } from "react";

import { keepFocus } from "@/shared/lib/keep-focus";
import { Button } from "@/shared/ui/button";
import { LiveRegion } from "@/shared/ui/live-region";

import { useOwnWalk } from "../hooks/use-own-walk";
import { StatusRow } from "./status-row";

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
    <StatusRow
      icon={
        <FootprintsIcon aria-hidden className="text-primary size-4 shrink-0" />
      }
      title="Walking"
      hint={hint}
    >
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
    </StatusRow>
  );
}

// Unmounts when the walk ends, which resets a Stop already sent.
export function WalkStatus({
  cohortId,
  hint,
}: Readonly<{ cohortId: string; hint?: string }>) {
  const { walking, stop } = useOwnWalk(cohortId);

  return (
    <LiveRegion>
      {walking && <WalkStatusView hint={hint} onStop={stop} />}
    </LiveRegion>
  );
}
