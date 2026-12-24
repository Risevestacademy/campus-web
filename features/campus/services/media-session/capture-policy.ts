import type { CaptureSource, CaptureSourceState } from "./contracts";

// A remembered selection may name a device that is gone or was never real, so
// it is only preferred: `exact` would reject before the permission prompt.
// `exact` is reserved for switching to a device the user picked from the list.
export type DeviceRequest = Readonly<{
  deviceId: string;
  match: "exact" | "ideal";
}>;

export function createInitialCaptureState(
  desiredEnabled: boolean,
  selectedDeviceId = "",
): CaptureSourceState {
  return {
    desiredEnabled,
    devices: [],
    devicesRequirePermission: false,
    error: null,
    selectedDeviceId,
    status: desiredEnabled ? "idle" : "disabled",
    track: null,
  };
}

function getDeviceConstraint(request?: DeviceRequest) {
  if (!request?.deviceId) return undefined;

  return request.match === "exact"
    ? { exact: request.deviceId }
    : { ideal: request.deviceId };
}

export function getConstraints(
  source: CaptureSource,
  request?: DeviceRequest,
): MediaStreamConstraints {
  const deviceConstraint = getDeviceConstraint(request);

  if (source === "camera") {
    return {
      audio: false,
      video: {
        deviceId: deviceConstraint,
        facingMode: { ideal: "user" },
        frameRate: { ideal: 30, max: 30 },
        height: { ideal: 720 },
        width: { ideal: 1280 },
      },
    };
  }

  return {
    audio: {
      autoGainControl: true,
      deviceId: deviceConstraint,
      echoCancellation: true,
      noiseSuppression: true,
    },
    video: false,
  };
}

export function getTrack(stream: MediaStream, source: CaptureSource) {
  return source === "camera"
    ? stream.getVideoTracks()[0]
    : stream.getAudioTracks()[0];
}
