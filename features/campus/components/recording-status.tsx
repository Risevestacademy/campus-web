"use client";

import { useMediaSession } from "../services/media-session/media-session-provider";

export function RecordingStatusView() {
  return (
    <div className="bg-background flex items-center gap-2 rounded-2xl py-2 pr-3 pl-2.5 text-sm">
      <span aria-hidden className="grid size-4 shrink-0 place-items-center">
        <span className="bg-destructive size-2 rounded-full" />
      </span>
      <p className="grid min-w-0">
        <span className="font-medium">Recording</span>
        <span className="text-foreground-secondary -mt-px truncate text-xs">
          This space is being recorded
        </span>
      </p>
    </div>
  );
}

// Not tied to a meeting: the recording captures everyone in the room, met or
// not.
export function RecordingStatus() {
  const recording = useMediaSession((state) => state.roomRecording);

  return (
    <div role="status" className="empty:hidden">
      {recording ? <RecordingStatusView /> : null}
    </div>
  );
}
