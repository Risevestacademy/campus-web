import type {
  RecordingAction,
  RecordingOutcome,
} from "./recording-api.adapter";

type RecordingRefusal = Exclude<RecordingOutcome, "accepted" | "signed-out">;

const UNAVAILABLE_MESSAGE =
  "Recording isn't available right now. Try again in a few minutes.";

export const RECORDING_REFUSAL_MESSAGES: Readonly<
  Record<RecordingAction, Readonly<Record<RecordingRefusal, string>>>
> = {
  start: {
    "not-allowed": "You can't record this space.",
    "not-found": "This space isn't available.",
    busy: "Recording couldn't start. It may already be starting, or the call hasn't begun. Try again in a moment.",
    unavailable: UNAVAILABLE_MESSAGE,
  },
  stop: {
    "not-allowed": "You can't stop this recording.",
    "not-found": "Nothing is being recorded in this space.",
    busy: "The recording is still starting. Try again in a moment.",
    unavailable: UNAVAILABLE_MESSAGE,
  },
};
