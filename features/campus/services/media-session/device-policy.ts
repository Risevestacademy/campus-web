import type {
  AudioOutputState,
  CaptureSourceState,
  MediaDeviceOption,
  MediaSessionErrorCode,
} from "./contracts";

export type SelectableAudioOutputMediaDevices = MediaDevices &
  Readonly<{
    selectAudioOutput?: () => Promise<MediaDeviceInfo>;
  }>;

export function getErrorCode(error: unknown): MediaSessionErrorCode {
  if (!(error instanceof DOMException)) return "unknown";

  switch (error.name) {
    case "NotAllowedError":
    case "SecurityError":
      return "permission-denied";
    case "NotFoundError":
    case "OverconstrainedError":
      return "device-unavailable";
    case "AbortError":
    case "NotReadableError":
      return "device-unreadable";
    default:
      return "unknown";
  }
}

export function getFailureStatus(errorCode: MediaSessionErrorCode) {
  if (errorCode === "permission-denied") return "denied" as const;
  if (errorCode === "device-unavailable") return "unavailable" as const;
  return "failed" as const;
}

export function supportsAudioOutputSelection(
  mediaDevices: MediaDevices | undefined,
) {
  return (
    typeof (mediaDevices as SelectableAudioOutputMediaDevices | undefined)
      ?.selectAudioOutput === "function"
  );
}

// A missing device only blocks capture until discovery lists one again. A stale
// selection is dropped because its `exact` constraint would fail every retry.
export function withDiscoveredDevices(
  source: CaptureSourceState,
  devices: readonly MediaDeviceOption[],
  devicesRequirePermission: boolean,
): CaptureSourceState {
  const canRecover =
    !source.track &&
    source.status !== "requesting" &&
    source.error === "device-unavailable" &&
    devices.length > 0;

  if (!canRecover) return { ...source, devices, devicesRequirePermission };

  const isSelectedDeviceListed = devices.some(
    (device) => device.id === source.selectedDeviceId,
  );

  return {
    ...source,
    devices,
    devicesRequirePermission,
    error: null,
    selectedDeviceId: isSelectedDeviceListed ? source.selectedDeviceId : "",
    status: "disabled",
  };
}

// A selected speaker that is no longer listed gives way to the default one.
export function withDiscoveredSpeakers(
  output: AudioOutputState,
  speakers: readonly MediaDeviceOption[],
): AudioOutputState {
  const defaultDeviceId =
    speakers.find((device) => device.isDefault)?.id ?? speakers[0]?.id ?? "";
  const isSelectionKept =
    output.selectedDeviceId !== "" &&
    speakers.some((device) => device.id === output.selectedDeviceId);

  return {
    ...output,
    devices: speakers,
    error: null,
    selectedDeviceId: isSelectionKept
      ? output.selectedDeviceId
      : defaultDeviceId,
    status: output.supportsSelection ? "ready" : "unsupported",
  };
}

// The device a live track came from was unplugged or revoked.
export function hasLostSelectedDevice(source: CaptureSourceState): boolean {
  return (
    source.track !== null &&
    source.selectedDeviceId !== "" &&
    !source.devices.some((device) => device.id === source.selectedDeviceId)
  );
}
