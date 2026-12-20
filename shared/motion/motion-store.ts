import { createStoredPreference } from "@/shared/lib/stored-preference";

import {
  MOTION_CHANGE_EVENT,
  MOTION_STORAGE_KEY,
  type MotionPreference,
  parseMotionPreference,
  SERVER_MOTION_PREFERENCE,
} from "./motion";

const storedMotion = createStoredPreference({
  key: MOTION_STORAGE_KEY,
  changeEvent: MOTION_CHANGE_EVENT,
  parse: parseMotionPreference,
});

function applyMotionPreference(preference: MotionPreference): void {
  if (preference === "reduce") {
    document.documentElement.dataset.motion = "reduce";
  } else {
    delete document.documentElement.dataset.motion;
  }
}

export function getMotionPreferenceSnapshot(): MotionPreference {
  return document.documentElement.dataset.motion === "reduce"
    ? "reduce"
    : "device";
}

export function getServerMotionPreferenceSnapshot(): MotionPreference {
  return SERVER_MOTION_PREFERENCE;
}

export function setMotionPreference(preference: MotionPreference): void {
  applyMotionPreference(preference);
  storedMotion.write(preference === "reduce" ? preference : undefined);
}

export function subscribeToMotionPreference(
  onStoreChange: () => void,
): () => void {
  return storedMotion.subscribe(onStoreChange, applyMotionPreference);
}
