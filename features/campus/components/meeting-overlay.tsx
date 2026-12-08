"use client";

import { AnimatePresence } from "motion/react";

import type { Hearing } from "@/core/presence";

import { useMeeting } from "../hooks/use-meeting";
import { useMeetingViewShown } from "../hooks/use-meeting-view-shown";
import { useSpaceLock } from "../hooks/use-space-lock";
import { useMediaSession } from "../services/media-session/media-session-provider";
import { MeetingHeader } from "./meeting-header";
import { MeetingViewControls } from "./meeting-view-switch";

// Keyed by encounter, so it reports once per encounter even when the frame
// that empties one meeting and the frame that starts the next render together.
function MeetingViewShown({ hearing }: Readonly<{ hearing: Hearing }>) {
  useMeetingViewShown(hearing);
  return null;
}

export function MeetingOverlay({ cohortId }: Readonly<{ cohortId: string }>) {
  const meeting = useMeeting(cohortId);
  const lock = useSpaceLock(cohortId);
  const recording = useMediaSession((state) => state.roomRecording);

  return (
    <>
      <div className="relative z-30">
        <MeetingHeader lock={lock} meeting={meeting} recording={recording} />
      </div>
      {meeting ? (
        <MeetingViewShown key={meeting.encounter} hearing={meeting.hearing} />
      ) : null}
      <AnimatePresence>
        {meeting ? (
          <MeetingViewControls key="meeting-view" meeting={meeting} />
        ) : null}
      </AnimatePresence>
    </>
  );
}
