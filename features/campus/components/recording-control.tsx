"use client";

import { RecordIcon } from "@phosphor-icons/react/dist/ssr/Record";
import { cn } from "cn";

import { Button } from "@/shared/ui/button";

import { useRoomRecording } from "../hooks/use-room-recording";
import type { RecordingAction } from "../services/recording/recording-api.adapter";

const PENDING_LABELS: Readonly<Record<RecordingAction, string>> = {
  start: "Starting recording…",
  stop: "Stopping recording…",
};

type RecordingControlProps = Readonly<{
  className?: string;
  cohortId: string;
}>;

export function RecordingControl({
  className,
  cohortId,
}: RecordingControlProps) {
  const { recording, control } = useRoomRecording(cohortId);

  if (!control) return null;

  const label = control.pending
    ? PENDING_LABELS[control.pending]
    : recording
      ? "Stop recording"
      : "Record this space";

  return (
    <Button
      type="button"
      size="icon"
      variant="ghost"
      aria-label={label}
      aria-pressed={recording}
      title={label}
      onClick={control.toggle}
      className={cn(className, recording && "text-primary")}
    >
      <RecordIcon aria-hidden weight={recording ? "fill" : "regular"} />
    </Button>
  );
}
