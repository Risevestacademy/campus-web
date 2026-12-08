import { useMountEffect } from "@/shared/lib/use-mount-effect";
import { toast } from "@/shared/ui/toast";

import { useMediaSessionStore } from "../services/media-session/media-session-provider";

const RECORDING_TOAST_ID = "call-recording";

function closeRecordingFeedback() {
  toast.close(RECORDING_TOAST_ID);
}

// Says nothing when the flag drops: leaving the space drops it too, while the
// recording carries on there.
function reportRecording(recording: boolean) {
  if (!recording) {
    closeRecordingFeedback();
    return;
  }

  toast.add({
    id: RECORDING_TOAST_ID,
    priority: "high",
    title: "This space is being recorded",
    type: "info",
  });
}

export function useRecordingFeedback() {
  const store = useMediaSessionStore();

  useMountEffect(() => {
    const unsubscribe = store.subscribe((state, previous) => {
      if (state.roomRecording === previous.roomRecording) return;
      reportRecording(state.roomRecording);
    });

    return () => {
      unsubscribe();
      closeRecordingFeedback();
    };
  });
}
