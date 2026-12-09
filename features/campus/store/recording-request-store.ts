"use client";

import { ANALYTICS_EVENTS } from "@/core/analytics";
import { captureBrowserAnalyticsEvent } from "@/core/analytics/client";
import { browserApi } from "@/core/api/client/browser";
import { SIGN_IN_PATH } from "@/core/navigation";
import { replaceDocument } from "@/shared/lib/document-navigation";
import { toast } from "@/shared/ui/toast";

import {
  type RecordingAction,
  type RecordingOutcome,
  requestRecording,
} from "../services/recording/recording-api.adapter";
import { RECORDING_REFUSAL_MESSAGES } from "../services/recording/recording-messages";

const REQUEST_TOAST_ID = "room-recording-request";

// The action on its way for each cohort, kept outside React so a second press
// in the same tick sees it and sends nothing.
const inFlight = new Map<string, RecordingAction>();
const listeners = new Set<() => void>();

function publish(): void {
  listeners.forEach((listener) => listener());
}

export function subscribeToRecordingRequests(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function getRecordingRequest(cohortId: string): RecordingAction | null {
  return inFlight.get(cohortId) ?? null;
}

export function resetRecordingRequests(): void {
  inFlight.clear();
  publish();
}

// An accepted request says nothing: LiveKit's notice tells everyone once the
// recording starts.
function reportOutcome(
  action: RecordingAction,
  outcome: RecordingOutcome,
): void {
  captureBrowserAnalyticsEvent(ANALYTICS_EVENTS.CAMPUS_RECORDING_REQUESTED, {
    action,
    outcome,
  });
  if (outcome === "accepted") return;
  if (outcome === "signed-out") {
    replaceDocument(SIGN_IN_PATH);
    return;
  }
  toast.add({
    id: REQUEST_TOAST_ID,
    priority: "high",
    title: RECORDING_REFUSAL_MESSAGES[action][outcome],
    type: "warning",
  });
}

export async function requestRoomRecording(
  cohortId: string,
  { action, spaceId }: Readonly<{ action: RecordingAction; spaceId: string }>,
): Promise<void> {
  if (inFlight.has(cohortId)) return;
  inFlight.set(cohortId, action);
  publish();
  try {
    reportOutcome(
      action,
      await requestRecording(browserApi, { action, cohortId, spaceId }),
    );
  } finally {
    inFlight.delete(cohortId);
    publish();
  }
}
