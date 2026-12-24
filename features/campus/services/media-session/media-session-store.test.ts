import { beforeEach, describe, expect, it, vi } from "vitest";

import type {
  LocalPublicationChange,
  MeetingMediaTransport,
  MeetingMediaTransportCallbacks,
  RemotePublicationChange,
  VideoLayer,
} from "./contracts";
import { createMediaSessionStore } from "./media-session-store";

type TestTrack = MediaStreamTrack &
  Readonly<{ stop: ReturnType<typeof vi.fn> }>;

function createTrack(kind: "audio" | "video", deviceId: string): TestTrack {
  const target = new EventTarget();
  const stop = vi.fn();

  return Object.assign(target, {
    enabled: true,
    getSettings: () => ({ deviceId }),
    kind,
    readyState: "live",
    stop,
  }) as unknown as TestTrack;
}

function createStream(tracks: readonly MediaStreamTrack[] = []): MediaStream {
  const ownedTracks = [...tracks];

  return {
    addTrack: (track: MediaStreamTrack) => ownedTracks.push(track),
    getAudioTracks: () => ownedTracks.filter((track) => track.kind === "audio"),
    getTracks: () => [...ownedTracks],
    getVideoTracks: () => ownedTracks.filter((track) => track.kind === "video"),
    removeTrack: (track: MediaStreamTrack) => {
      const index = ownedTracks.indexOf(track);
      if (index >= 0) ownedTracks.splice(index, 1);
    },
  } as unknown as MediaStream;
}

function createDevice(
  deviceId: string,
  kind: MediaDeviceKind,
  label: string,
): MediaDeviceInfo {
  const device = { deviceId, groupId: `${deviceId}-group`, kind, label };
  return { ...device, toJSON: () => device } as MediaDeviceInfo;
}

function createMediaDevices(
  getUserMedia: (constraints: MediaStreamConstraints) => Promise<MediaStream>,
) {
  return Object.assign(new EventTarget(), {
    enumerateDevices: vi
      .fn()
      .mockResolvedValue([
        createDevice("camera-1", "videoinput", "Studio Camera"),
        createDevice("microphone-1", "audioinput", "Studio Microphone"),
        createDevice("speaker-1", "audiooutput", "Studio Speakers"),
      ]),
    getUserMedia: vi.fn(getUserMedia),
  }) as unknown as MediaDevices;
}

function hasExactDeviceConstraint(constraints: MediaStreamConstraints) {
  const { deviceId } = (constraints.video ||
    constraints.audio) as MediaTrackConstraints;
  return typeof deviceId === "object" && "exact" in deviceId;
}

// The browser answers each enumeration with the devices connected when it was
// asked; the test decides when, so answers can arrive out of order.
function answerEnumerationsOnDemand(mediaDevices: MediaDevices) {
  const pending: Array<() => void> = [];
  let connected: readonly MediaDeviceInfo[] = [];
  vi.mocked(mediaDevices.enumerateDevices).mockImplementation(() => {
    const devicesAtCall = connected;
    return new Promise((resolve) => {
      pending.push(() => resolve([...devicesAtCall]));
    });
  });

  return {
    connect(devices: readonly MediaDeviceInfo[]) {
      connected = devices;
    },
    async answerNewestFirst() {
      while (pending.length > 0) {
        pending.pop()?.();
        await new Promise((resolve) => setTimeout(resolve, 0));
      }
    },
  };
}

function createPermissionPlaceholders() {
  return [
    createDevice("", "audioinput", ""),
    createDevice("", "videoinput", ""),
    createDevice("", "audiooutput", ""),
  ];
}

function storeMediaControlPreferences(
  cameraEnabled: boolean,
  microphoneEnabled: boolean,
) {
  window.localStorage.setItem(
    "campus-media-control-preferences",
    JSON.stringify({ cameraEnabled, microphoneEnabled }),
  );
}

function createTransport() {
  const changes: LocalPublicationChange[] = [];
  const connections: MeetingMediaTransportCallbacks[] = [];
  const disconnect = vi.fn(() => {
    remoteListener = undefined;
  });
  const retry = vi.fn();
  const setBroadcastSpeaking =
    vi.fn<MeetingMediaTransport["setBroadcastSpeaking"]>();
  const setVideoDemand = vi.fn<MeetingMediaTransport["setVideoDemand"]>();
  let remoteListener: ((change: RemotePublicationChange) => void) | undefined;
  const transport: MeetingMediaTransport = {
    connect(callbacks) {
      connections.push(callbacks);
      remoteListener = callbacks.onRemotePublicationChange;
      return disconnect;
    },
    handleLocalPublicationChange: (change) => changes.push(change),
    retry,
    setBroadcastSpeaking,
    setVideoDemand,
  };

  return {
    changes,
    connections,
    disconnect,
    retry,
    setBroadcastSpeaking,
    setVideoDemand,
    emitRemote: (change: RemotePublicationChange) => remoteListener?.(change),
    transport,
  };
}

describe("media session store", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it("starts with camera and microphone off when no preference is stored", async () => {
    const mediaDevices = createMediaDevices(async () => createStream());
    const store = createMediaSessionStore({
      createMediaStream: () => createStream(),
      mediaDevices,
    });

    await store.getState().start();

    expect(mediaDevices.getUserMedia).not.toHaveBeenCalled();
    expect(store.getState().camera).toMatchObject({
      desiredEnabled: false,
      status: "disabled",
      track: null,
    });
    expect(store.getState().microphone).toMatchObject({
      desiredEnabled: false,
      status: "disabled",
      track: null,
    });
    expect(store.getState().localPublications).toEqual({});
  });

  it("starts a new route session with sources off even when legacy enabled intent exists", async () => {
    storeMediaControlPreferences(true, true);
    const mediaDevices = createMediaDevices(async () => createStream());
    const store = createMediaSessionStore({
      createMediaStream: () => createStream(),
      mediaDevices,
    });

    await store.getState().start();

    expect(mediaDevices.getUserMedia).not.toHaveBeenCalled();
    expect(store.getState().camera).toMatchObject({
      desiredEnabled: false,
      status: "disabled",
      track: null,
    });
    expect(store.getState().microphone).toMatchObject({
      desiredEnabled: false,
      status: "disabled",
      track: null,
    });
    expect(store.getState().localPublications).toEqual({});
  });

  it("restores selected devices without enabling capture", async () => {
    const firstMediaDevices = createMediaDevices(async () => createStream());
    const firstStore = createMediaSessionStore({
      createMediaStream: () => createStream(),
      mediaDevices: firstMediaDevices,
    });
    await firstStore.getState().start();

    await firstStore.getState().selectInputDevice("camera", "camera-1");
    await firstStore.getState().selectInputDevice("microphone", "microphone-1");
    firstStore.getState().selectOutputDevice("speaker-1");
    firstStore.getState().stop();

    const secondMediaDevices = createMediaDevices(async () => createStream());
    const secondStore = createMediaSessionStore({
      createMediaStream: () => createStream(),
      mediaDevices: secondMediaDevices,
    });
    await secondStore.getState().start();

    expect(secondMediaDevices.getUserMedia).not.toHaveBeenCalled();
    expect(secondStore.getState().camera).toMatchObject({
      desiredEnabled: false,
      selectedDeviceId: "camera-1",
      track: null,
    });
    expect(secondStore.getState().microphone).toMatchObject({
      desiredEnabled: false,
      selectedDeviceId: "microphone-1",
      track: null,
    });
    expect(secondStore.getState().output.selectedDeviceId).toBe("speaker-1");
  });

  it("releases the camera when it is switched off", async () => {
    const camera = createTrack("video", "camera-1");
    const mediaDevices = createMediaDevices(async () => createStream([camera]));
    const { changes, transport } = createTransport();
    const store = createMediaSessionStore({
      createMediaStream: () => createStream(),
      mediaDevices,
      transport,
    });
    await store.getState().start();
    store.getState().connect();

    await store.getState().toggleSource("camera");
    await store.getState().toggleSource("camera");

    expect(camera.stop).toHaveBeenCalledOnce();
    expect(store.getState().camera).toMatchObject({
      desiredEnabled: false,
      status: "disabled",
      track: null,
    });
    expect(store.getState().localPublications.camera).toBeUndefined();
    expect(changes.at(-1)).toMatchObject({
      previousTrack: camera,
      source: "camera",
      type: "removed",
    });
  });

  it("keeps a refused camera refused until the call reports a new outcome", async () => {
    const mediaDevices = createMediaDevices(async () =>
      createStream([createTrack("video", "camera-1")]),
    );
    const { connections, transport } = createTransport();
    const store = createMediaSessionStore({
      createMediaStream: () => createStream(),
      mediaDevices,
      transport,
    });
    await store.getState().start();
    store.getState().connect();
    await store.getState().toggleSource("camera");

    connections[0]?.onCameraPublishOutcome(true);
    await store.getState().toggleSource("camera");
    await store.getState().toggleSource("camera");
    const refused = store.getState().cameraPublishFailed;
    connections[0]?.onCameraPublishOutcome(false);

    expect(refused).toBe(true);
    expect(store.getState().cameraPublishFailed).toBe(false);
  });

  it("shows the room's recording until the session stops", async () => {
    const { connections, transport } = createTransport();
    const store = createMediaSessionStore({
      createMediaStream: () => createStream(),
      mediaDevices: createMediaDevices(async () => createStream()),
      transport,
    });
    await store.getState().start();
    store.getState().connect();

    connections[0]?.onRecordingChange(true);
    const recording = store.getState().roomRecording;
    store.getState().stop();

    expect(recording).toBe(true);
    expect(store.getState().roomRecording).toBe(false);
  });

  it("does not acquire an input selected while its source is off", async () => {
    const mediaDevices = createMediaDevices(async () =>
      createStream([createTrack("video", "camera-2")]),
    );
    const store = createMediaSessionStore({
      createMediaStream: () => createStream(),
      mediaDevices,
    });
    await store.getState().start();

    const failure = await store
      .getState()
      .selectInputDevice("camera", "camera-2");

    expect(failure).toBeNull();
    expect(mediaDevices.getUserMedia).not.toHaveBeenCalled();
    expect(store.getState().camera).toMatchObject({
      desiredEnabled: false,
      selectedDeviceId: "camera-2",
      status: "disabled",
      track: null,
    });
  });

  it("keeps microphone capture usable when camera permission is denied", async () => {
    const microphone = createTrack("audio", "microphone-1");
    const mediaDevices = createMediaDevices(async (constraints) => {
      if (constraints.video) {
        throw new DOMException("denied", "NotAllowedError");
      }

      return createStream([microphone]);
    });
    const store = createMediaSessionStore({
      createMediaStream: () => createStream(),
      mediaDevices,
    });

    await store.getState().start();
    const cameraFailure = await store.getState().toggleSource("camera");
    const microphoneFailure = await store.getState().toggleSource("microphone");

    expect(cameraFailure).toBe("permission-denied");
    expect(microphoneFailure).toBeNull();
    expect(store.getState().camera.status).toBe("denied");
    expect(store.getState().microphone.status).toBe("ready");
    expect(store.getState().localPublications.microphone?.track).toBe(
      microphone,
    );
  });

  it("releases the microphone and reacquires the selected device", async () => {
    const firstMicrophone = createTrack("audio", "microphone-1");
    const secondMicrophone = createTrack("audio", "microphone-1");
    const microphones = [firstMicrophone, secondMicrophone];
    const mediaDevices = createMediaDevices(async () =>
      createStream([microphones.shift()!]),
    );
    const { changes, transport } = createTransport();
    const store = createMediaSessionStore({
      createMediaStream: () => createStream(),
      mediaDevices,
      transport,
    });
    await store.getState().start();
    store.getState().connect();
    await store.getState().toggleSource("microphone");

    await store.getState().toggleSource("microphone");

    expect(firstMicrophone.stop).toHaveBeenCalledOnce();
    expect(store.getState().microphone).toMatchObject({
      desiredEnabled: false,
      selectedDeviceId: "microphone-1",
      status: "disabled",
      track: null,
    });
    expect(store.getState().localPublications.microphone).toBeUndefined();
    expect(changes.at(-1)).toMatchObject({
      previousTrack: firstMicrophone,
      source: "microphone",
      type: "removed",
    });

    await store.getState().toggleSource("microphone");

    expect(mediaDevices.getUserMedia).toHaveBeenCalledTimes(2);
    expect(mediaDevices.getUserMedia).toHaveBeenLastCalledWith({
      audio: expect.objectContaining({
        deviceId: { ideal: "microphone-1" },
      }),
      video: false,
    });
    expect(store.getState().microphone.track).toBe(secondMicrophone);
    expect(store.getState().localPublications.microphone?.track).toBe(
      secondMicrophone,
    );
    expect(changes.at(-1)).toMatchObject({
      publication: { track: secondMicrophone },
      type: "added",
    });
  });

  it("prefers a remembered microphone so a missing one cannot block the permission prompt", async () => {
    window.localStorage.setItem(
      "campus-media-device-preferences",
      JSON.stringify({ microphoneDeviceId: "unplugged-microphone" }),
    );
    const microphone = createTrack("audio", "microphone-1");
    const mediaDevices = createMediaDevices(async (constraints) => {
      if (hasExactDeviceConstraint(constraints)) {
        throw new DOMException("missing", "OverconstrainedError");
      }
      return createStream([microphone]);
    });
    const store = createMediaSessionStore({
      createMediaStream: () => createStream(),
      mediaDevices,
    });
    await store.getState().start();

    expect(await store.getState().toggleSource("microphone")).toBeNull();

    expect(mediaDevices.getUserMedia).toHaveBeenCalledWith({
      audio: expect.objectContaining({
        deviceId: { ideal: "unplugged-microphone" },
      }),
      video: false,
    });
    expect(store.getState().microphone).toMatchObject({
      error: null,
      selectedDeviceId: "microphone-1",
      status: "ready",
      track: microphone,
    });
  });

  it("switches a live microphone to the exact device picked from the list", async () => {
    const microphones = [
      createTrack("audio", "microphone-1"),
      createTrack("audio", "microphone-2"),
    ];
    const mediaDevices = createMediaDevices(async () =>
      createStream([microphones.shift()!]),
    );
    const store = createMediaSessionStore({
      createMediaStream: () => createStream(),
      mediaDevices,
    });
    await store.getState().start();
    await store.getState().toggleSource("microphone");

    await store.getState().selectInputDevice("microphone", "microphone-2");

    expect(mediaDevices.getUserMedia).toHaveBeenLastCalledWith({
      audio: expect.objectContaining({
        deviceId: { exact: "microphone-2" },
      }),
      video: false,
    });
    expect(store.getState().microphone.selectedDeviceId).toBe("microphone-2");
  });

  it("offers no device until permission reveals real ones", async () => {
    const microphone = createTrack("audio", "microphone-1");
    const mediaDevices = createMediaDevices(async () =>
      createStream([microphone]),
    );
    const enumerateDevices = vi.mocked(mediaDevices.enumerateDevices);
    enumerateDevices.mockResolvedValue(createPermissionPlaceholders());
    const store = createMediaSessionStore({
      createMediaStream: () => createStream(),
      mediaDevices,
    });
    await store.getState().start();

    await store.getState().refreshDevices();

    expect(store.getState().microphone).toMatchObject({
      devices: [],
      devicesRequirePermission: true,
      selectedDeviceId: "",
    });
    expect(store.getState().camera.devicesRequirePermission).toBe(true);
    expect(store.getState().output).toMatchObject({
      devices: [],
      selectedDeviceId: "",
    });

    enumerateDevices.mockResolvedValue([
      createDevice("microphone-1", "audioinput", "Studio Microphone"),
      createDevice("", "videoinput", ""),
      createDevice("speaker-1", "audiooutput", "Studio Speakers"),
    ]);

    expect(await store.getState().toggleSource("microphone")).toBeNull();

    expect(mediaDevices.getUserMedia).toHaveBeenCalledWith({
      audio: expect.objectContaining({ deviceId: undefined }),
      video: false,
    });
    expect(store.getState().microphone).toMatchObject({
      devices: [
        { id: "microphone-1", isDefault: false, label: "Studio Microphone" },
      ],
      devicesRequirePermission: false,
      selectedDeviceId: "microphone-1",
      status: "ready",
    });
    expect(store.getState().camera.devicesRequirePermission).toBe(true);
    expect(store.getState().output.selectedDeviceId).toBe("speaker-1");
  });

  it("releases a camera acquired after it was switched off while pending", async () => {
    const camera = createTrack("video", "camera-1");
    const microphone = createTrack("audio", "microphone-1");
    let resolveCamera: ((stream: MediaStream) => void) | undefined;
    const mediaDevices = createMediaDevices(async (constraints) => {
      if (!constraints.video) return createStream([microphone]);

      return new Promise<MediaStream>((resolve) => {
        resolveCamera = resolve;
      });
    });
    const store = createMediaSessionStore({
      createMediaStream: () => createStream(),
      mediaDevices,
    });
    await store.getState().start();
    const enableCamera = store.getState().toggleSource("camera");

    await vi.waitFor(() => {
      expect(store.getState().camera.status).toBe("requesting");
    });
    await store.getState().toggleSource("camera");
    resolveCamera?.(createStream([camera]));
    await enableCamera;

    expect(camera.stop).toHaveBeenCalledOnce();
    expect(store.getState().camera).toMatchObject({
      desiredEnabled: false,
      status: "disabled",
      track: null,
    });
    expect(store.getState().localPublications.camera).toBeUndefined();
  });

  it("replaces a selected camera transactionally and stops the previous track", async () => {
    const firstCamera = createTrack("video", "camera-1");
    const secondCamera = createTrack("video", "camera-2");
    const microphone = createTrack("audio", "microphone-1");
    const mediaDevices = createMediaDevices(async (constraints) => {
      if (!constraints.video) return createStream([microphone]);
      const requestedId = (constraints.video as MediaTrackConstraints).deviceId;
      return createStream([requestedId ? secondCamera : firstCamera]);
    });
    const { changes, transport } = createTransport();
    const store = createMediaSessionStore({
      createMediaStream: () => createStream(),
      mediaDevices,
      transport,
    });
    await store.getState().start();
    store.getState().connect();
    await store.getState().toggleSource("camera");

    await store.getState().selectInputDevice("camera", "camera-2");

    expect(store.getState().camera.track).toBe(secondCamera);
    expect(store.getState().camera.selectedDeviceId).toBe("camera-2");
    expect(firstCamera.stop).toHaveBeenCalledOnce();
    expect(changes.find((change) => change.type === "replaced")).toMatchObject({
      previousTrack: firstCamera,
      publication: { track: secondCamera },
      type: "replaced",
    });
  });

  it("retains the current camera when replacement acquisition fails", async () => {
    const camera = createTrack("video", "camera-1");
    const microphone = createTrack("audio", "microphone-1");
    const mediaDevices = createMediaDevices(async (constraints) => {
      const requestedId = constraints.video
        ? (constraints.video as MediaTrackConstraints).deviceId
        : undefined;
      if (requestedId) throw new DOMException("busy", "NotReadableError");
      return createStream([constraints.video ? camera : microphone]);
    });
    const store = createMediaSessionStore({
      createMediaStream: () => createStream(),
      mediaDevices,
    });
    await store.getState().start();
    await store.getState().toggleSource("camera");

    const failure = await store
      .getState()
      .selectInputDevice("camera", "camera-2");

    expect(failure).toBe("device-unreadable");
    expect(store.getState().camera.track).toBe(camera);
    expect(store.getState().camera.selectedDeviceId).toBe("camera-1");
    expect(camera.stop).not.toHaveBeenCalled();
  });

  it("falls back to the default camera when the selected device disappears", async () => {
    const firstCamera = createTrack("video", "camera-1");
    const fallbackCamera = createTrack("video", "camera-2");
    const microphone = createTrack("audio", "microphone-1");
    let useFallbackCamera = false;
    const mediaDevices = createMediaDevices(async (constraints) =>
      createStream([
        constraints.video
          ? useFallbackCamera
            ? fallbackCamera
            : firstCamera
          : microphone,
      ]),
    );
    const enumerateDevices = vi.mocked(mediaDevices.enumerateDevices);
    const store = createMediaSessionStore({
      createMediaStream: () => createStream(),
      mediaDevices,
    });
    await store.getState().start();
    await store.getState().toggleSource("camera");

    useFallbackCamera = true;
    enumerateDevices.mockResolvedValue([
      createDevice("camera-2", "videoinput", "Fallback Camera"),
      createDevice("microphone-1", "audioinput", "Studio Microphone"),
    ]);
    mediaDevices.dispatchEvent(new Event("devicechange"));

    await vi.waitFor(() => {
      expect(store.getState().camera.track).toBe(fallbackCamera);
    });
    expect(store.getState().camera.selectedDeviceId).toBe("camera-2");
    expect(firstCamera.stop).toHaveBeenCalledOnce();
  });

  it("re-enables an unavailable camera once discovery lists a camera", async () => {
    const mediaDevices = createMediaDevices(async () => {
      throw new DOMException("missing", "NotFoundError");
    });
    const enumerateDevices = vi.mocked(mediaDevices.enumerateDevices);
    enumerateDevices.mockResolvedValue([]);
    const store = createMediaSessionStore({
      createMediaStream: () => createStream(),
      mediaDevices,
    });
    await store.getState().start();

    expect(await store.getState().toggleSource("camera")).toBe(
      "device-unavailable",
    );
    await store.getState().refreshDevices();
    expect(store.getState().camera).toMatchObject({
      error: "device-unavailable",
      status: "unavailable",
    });

    enumerateDevices.mockResolvedValue([
      createDevice("camera-1", "videoinput", "Studio Camera"),
    ]);
    mediaDevices.dispatchEvent(new Event("devicechange"));

    await vi.waitFor(() => {
      expect(store.getState().camera).toMatchObject({
        error: null,
        status: "disabled",
        track: null,
      });
    });
  });

  it("drops a stale camera selection when an unavailable camera recovers", async () => {
    const camera = createTrack("video", "camera-1");
    let isCameraConnected = false;
    const mediaDevices = createMediaDevices(async () => {
      if (!isCameraConnected) {
        throw new DOMException("missing", "NotFoundError");
      }
      return createStream([camera]);
    });
    const enumerateDevices = vi.mocked(mediaDevices.enumerateDevices);
    enumerateDevices.mockResolvedValue([]);
    const store = createMediaSessionStore({
      createMediaStream: () => createStream(),
      mediaDevices,
    });
    await store.getState().start();
    await store.getState().selectInputDevice("camera", "unplugged-camera");

    expect(await store.getState().toggleSource("camera")).toBe(
      "device-unavailable",
    );

    isCameraConnected = true;
    enumerateDevices.mockResolvedValue([
      createDevice("camera-1", "videoinput", "Studio Camera"),
    ]);
    await store.getState().refreshDevices();

    expect(store.getState().camera).toMatchObject({
      error: null,
      selectedDeviceId: "",
    });
    expect(await store.getState().toggleSource("camera")).toBeNull();
    expect(store.getState().camera.track).toBe(camera);
  });

  it("does not clear permission failures when devices are discovered", async () => {
    const mediaDevices = createMediaDevices(async () => {
      throw new DOMException("denied", "NotAllowedError");
    });
    const store = createMediaSessionStore({
      createMediaStream: () => createStream(),
      mediaDevices,
    });
    await store.getState().start();
    await store.getState().toggleSource("camera");

    await store.getState().refreshDevices();

    expect(store.getState().camera).toMatchObject({
      error: "permission-denied",
      status: "denied",
    });
  });

  it("shows the newest camera list when an older enumeration answers last", async () => {
    const mediaDevices = createMediaDevices(async () => createStream());
    const enumerations = answerEnumerationsOnDemand(mediaDevices);
    const store = createMediaSessionStore({
      createMediaStream: () => createStream(),
      mediaDevices,
    });
    await store.getState().start();
    const studioCamera = createDevice(
      "camera-1",
      "videoinput",
      "Studio Camera",
    );
    const deskCamera = createDevice("camera-2", "videoinput", "Desk Camera");

    enumerations.connect([studioCamera]);
    const olderRefresh = store.getState().refreshDevices();
    enumerations.connect([studioCamera, deskCamera]);
    const newerRefresh = store.getState().refreshDevices();
    await enumerations.answerNewestFirst();
    await Promise.all([olderRefresh, newerRefresh]);

    const cameraIds = store.getState().camera.devices.map(({ id }) => id);
    expect(cameraIds).toEqual(["camera-1", "camera-2"]);
  });

  it("ignores an enumeration that answers after the session stopped", async () => {
    const mediaDevices = createMediaDevices(async () => createStream());
    const enumerations = answerEnumerationsOnDemand(mediaDevices);
    const store = createMediaSessionStore({
      createMediaStream: () => createStream(),
      mediaDevices,
    });
    await store.getState().start();
    enumerations.connect([
      createDevice("camera-1", "videoinput", "Studio Camera"),
    ]);

    const refresh = store.getState().refreshDevices();
    store.getState().stop();
    await enumerations.answerNewestFirst();
    await refresh;

    expect(store.getState().camera.devices).toEqual([]);
    expect(store.getState().deviceDiscoveryStatus).toBe("idle");
  });

  it("keeps the last listed devices when a later enumeration fails", async () => {
    const mediaDevices = createMediaDevices(async () => createStream());
    const store = createMediaSessionStore({
      createMediaStream: () => createStream(),
      mediaDevices,
    });
    await store.getState().start();
    await store.getState().refreshDevices();

    vi.mocked(mediaDevices.enumerateDevices).mockRejectedValue(
      new DOMException("blocked", "NotAllowedError"),
    );
    await store.getState().refreshDevices();

    expect(store.getState().deviceDiscoveryStatus).toBe("failed");
    expect(store.getState().camera.devices).toEqual([
      { id: "camera-1", isDefault: false, label: "Studio Camera" },
    ]);
  });

  it("reports whether choosing a speaker failed", async () => {
    const selectAudioOutput = vi
      .fn()
      .mockRejectedValueOnce(new DOMException("dismissed", "NotAllowedError"))
      .mockResolvedValueOnce(
        createDevice("speaker-1", "audiooutput", "Studio Speakers"),
      );
    const mediaDevices = Object.assign(
      createMediaDevices(async () => createStream()),
      { selectAudioOutput },
    );
    const store = createMediaSessionStore({
      createMediaStream: () => createStream(),
      mediaDevices,
    });
    await store.getState().start();

    expect(await store.getState().chooseAudioOutput()).toBe(
      "permission-denied",
    );
    expect(await store.getState().chooseAudioOutput()).toBeNull();
    expect(store.getState().output).toMatchObject({
      error: null,
      selectedDeviceId: "speaker-1",
    });
  });

  it("reports an unsupported speaker picker", async () => {
    const store = createMediaSessionStore({
      createMediaStream: () => createStream(),
      mediaDevices: createMediaDevices(async () => createStream()),
    });
    await store.getState().start();

    expect(await store.getState().chooseAudioOutput()).toBe("unsupported");
  });

  it("accepts screen publications through the backend transport port", async () => {
    const camera = createTrack("video", "camera-1");
    const microphone = createTrack("audio", "microphone-1");
    const screen = createTrack("video", "screen-1");
    const mediaDevices = createMediaDevices(async (constraints) =>
      createStream([constraints.video ? camera : microphone]),
    );
    const { emitRemote, transport } = createTransport();
    const store = createMediaSessionStore({
      createMediaStream: () => createStream(),
      mediaDevices,
      transport,
    });
    await store.getState().start();
    store.getState().connect();

    emitRemote({
      publication: {
        enabled: true,
        origin: "remote",
        participantId: "participant-2",
        publicationId: "screen-share-1",
        source: "screen",
        stream: createStream([screen]),
        track: screen,
      },
      type: "upserted",
    });

    expect(
      store.getState().remotePublications["participant-2"]?.screen,
    ).toMatchObject({
      participantId: "participant-2",
      publicationId: "screen-share-1",
      source: "screen",
    });

    emitRemote({
      participantId: "participant-2",
      publicationId: "screen-share-1",
      source: "screen",
      type: "removed",
    });

    expect(
      store.getState().remotePublications["participant-2"],
    ).toBeUndefined();
  });

  it("publishes nothing to the transport before the session connects", async () => {
    const camera = createTrack("video", "camera-1");
    const mediaDevices = createMediaDevices(async () => createStream([camera]));
    const { changes, connections, transport } = createTransport();
    const store = createMediaSessionStore({
      createMediaStream: () => createStream(),
      mediaDevices,
      transport,
    });
    await store.getState().start();

    await store.getState().toggleSource("camera");

    expect(store.getState().localPublications.camera?.track).toBe(camera);
    expect(connections).toEqual([]);
    expect(changes).toEqual([]);
  });

  it("exposes call status and remote gains from the transport until stop", async () => {
    const { connections, transport } = createTransport();
    const store = createMediaSessionStore({
      createMediaStream: () => createStream(),
      mediaDevices: createMediaDevices(async () => createStream()),
      transport,
    });
    await store.getState().start();
    store.getState().connect();

    connections[0]?.onStatusChange("connecting");
    connections[0]?.onRemoteAudioGainsChange({ "participant-2": 0.5 });
    const connected = store.getState();
    store.getState().stop();

    expect(connected).toMatchObject({
      callAudioStatus: "connecting",
      remoteAudioGains: { "participant-2": 0.5 },
    });
    expect(store.getState()).toMatchObject({
      callAudioStatus: "idle",
      remoteAudioGains: {},
    });
  });

  it("tries the call again only while connected", async () => {
    const { retry, transport } = createTransport();
    const store = createMediaSessionStore({
      createMediaStream: () => createStream(),
      mediaDevices: createMediaDevices(async () => createStream()),
      transport,
    });
    await store.getState().start();

    store.getState().retryCallAudio();
    store.getState().connect();
    store.getState().retryCallAudio();
    store.getState().stop();
    store.getState().retryCallAudio();

    expect(retry).toHaveBeenCalledOnce();
  });

  it("connects once and replays the publications chosen before Join", async () => {
    const camera = createTrack("video", "camera-1");
    const mediaDevices = createMediaDevices(async () => createStream([camera]));
    const { changes, connections, transport } = createTransport();
    const store = createMediaSessionStore({
      createMediaStream: () => createStream(),
      mediaDevices,
      transport,
    });
    await store.getState().start();
    await store.getState().toggleSource("camera");

    store.getState().connect();
    store.getState().connect();

    expect(connections).toHaveLength(1);
    expect(changes).toEqual([
      {
        publication: expect.objectContaining({
          source: "camera",
          track: camera,
        }),
        type: "added",
      },
    ]);
  });

  it("disconnects once when the session ends and stops forwarding changes", async () => {
    const camera = createTrack("video", "camera-1");
    const remoteMicrophone = createTrack("audio", "remote-microphone");
    const mediaDevices = createMediaDevices(async () => createStream([camera]));
    const { changes, disconnect, emitRemote, transport } = createTransport();
    const store = createMediaSessionStore({
      createMediaStream: () => createStream(),
      mediaDevices,
      transport,
    });
    await store.getState().start();
    store.getState().connect();
    await store.getState().toggleSource("camera");
    emitRemote({
      publication: {
        enabled: true,
        origin: "remote",
        participantId: "participant-2",
        publicationId: "remote-microphone",
        source: "microphone",
        stream: createStream([remoteMicrophone]),
        track: remoteMicrophone,
      },
      type: "upserted",
    });
    const changesBeforeStop = changes.length;

    store.getState().stop();
    store.getState().stop();

    expect(disconnect).toHaveBeenCalledOnce();
    expect(changes).toHaveLength(changesBeforeStop);
    expect(store.getState().remotePublications).toEqual({});
  });

  it("stops owned tracks and clears publications when the session ends", async () => {
    const camera = createTrack("video", "camera-1");
    const microphone = createTrack("audio", "microphone-1");
    const mediaDevices = createMediaDevices(async (constraints) =>
      createStream([constraints.video ? camera : microphone]),
    );
    const store = createMediaSessionStore({
      createMediaStream: () => createStream(),
      mediaDevices,
    });
    await store.getState().start();
    await store.getState().toggleSource("camera");
    await store.getState().toggleSource("microphone");

    store.getState().stop();

    expect(camera.stop).toHaveBeenCalledOnce();
    expect(microphone.stop).toHaveBeenCalledOnce();
    expect(store.getState().localPublications).toEqual({});
  });
});

describe("device access request", () => {
  const NAMED_CAMERA = createDevice("camera-1", "videoinput", "Studio Camera");
  const NAMED_MICROPHONE = createDevice(
    "microphone-1",
    "audioinput",
    "Studio Microphone",
  );

  function setup(
    enumerated: readonly MediaDeviceInfo[],
    getUserMedia: () => Promise<MediaStream> = async () => createStream(),
  ) {
    const mediaDevices = createMediaDevices(getUserMedia);
    vi.mocked(mediaDevices.enumerateDevices).mockResolvedValue([...enumerated]);
    const transport = createTransport();
    const store = createMediaSessionStore({
      createMediaStream: () => createStream(),
      mediaDevices,
      transport: transport.transport,
    });
    return { mediaDevices, store, transport };
  }

  it.each([
    ["both", createPermissionPlaceholders(), { audio: true, video: true }],
    [
      "the camera",
      [NAMED_MICROPHONE, createDevice("", "videoinput", "")],
      { audio: false, video: true },
    ],
    [
      "the microphone",
      [NAMED_CAMERA, createDevice("", "audioinput", "")],
      { audio: true, video: false },
    ],
  ])("asks in one prompt for %s while hidden", async (_, devices, expected) => {
    const { mediaDevices, store } = setup(devices);

    await expect(store.getState().requestDeviceAccess()).resolves.toBe(
      "granted",
    );

    expect(mediaDevices.getUserMedia).toHaveBeenCalledOnce();
    expect(mediaDevices.getUserMedia).toHaveBeenCalledWith(expected);
  });

  it("captures nothing once every device is named", async () => {
    const { mediaDevices, store } = setup([NAMED_CAMERA, NAMED_MICROPHONE]);

    await expect(store.getState().requestDeviceAccess()).resolves.toBe(
      "not_needed",
    );

    expect(mediaDevices.getUserMedia).not.toHaveBeenCalled();
  });

  it("releases what it captured and leaves camera and microphone off", async () => {
    const tracks = [
      createTrack("audio", "microphone-1"),
      createTrack("video", "camera-1"),
    ];
    const { store, transport } = setup(
      createPermissionPlaceholders(),
      async () => createStream(tracks),
    );
    await store.getState().start();
    store.getState().connect();

    await store.getState().requestDeviceAccess();

    for (const track of tracks) expect(track.stop).toHaveBeenCalledOnce();
    expect(store.getState().localPublications).toEqual({});
    expect(transport.changes).toEqual([]);
    for (const source of ["camera", "microphone"] as const) {
      expect(store.getState()[source]).toMatchObject({
        desiredEnabled: false,
        error: null,
        status: "disabled",
        track: null,
      });
    }
  });

  it("lists the devices the grant revealed", async () => {
    const { mediaDevices, store } = setup(createPermissionPlaceholders());
    vi.mocked(mediaDevices.getUserMedia).mockImplementation(async () => {
      vi.mocked(mediaDevices.enumerateDevices).mockResolvedValue([
        NAMED_CAMERA,
      ]);
      return createStream();
    });
    await store.getState().start();

    await store.getState().requestDeviceAccess();

    expect(store.getState().camera.devices).toEqual([
      { id: "camera-1", isDefault: false, label: "Studio Camera" },
    ]);
  });

  // Closing the prompt raises the same error as blocking the site, and a
  // recorded denial disables the toggle: the member's click must still ask.
  it.each([
    ["NotAllowedError", "declined"],
    ["NotReadableError", "failed"],
  ])("records no error after %s", async (errorName, outcome) => {
    const { mediaDevices, store } = setup(createPermissionPlaceholders(), () =>
      Promise.reject(new DOMException("refused", errorName)),
    );
    await store.getState().start();

    await expect(store.getState().requestDeviceAccess()).resolves.toBe(outcome);

    expect(store.getState().camera).toMatchObject({
      error: null,
      status: "disabled",
    });

    await store.getState().toggleSource("camera");
    expect(mediaDevices.getUserMedia).toHaveBeenCalledTimes(2);
  });

  it("reports unsupported when the browser cannot list devices", async () => {
    const { mediaDevices, store } = setup([]);
    vi.mocked(mediaDevices.enumerateDevices).mockRejectedValue(
      new Error("no enumeration"),
    );

    await expect(store.getState().requestDeviceAccess()).resolves.toBe(
      "unsupported",
    );
    expect(mediaDevices.getUserMedia).not.toHaveBeenCalled();
  });

  it("does not prompt after the session stops during discovery", async () => {
    const discovery = Promise.withResolvers<MediaDeviceInfo[]>();
    const { mediaDevices, store } = setup(createPermissionPlaceholders());
    vi.mocked(mediaDevices.enumerateDevices).mockReturnValueOnce(
      discovery.promise,
    );
    await store.getState().start();

    const request = store.getState().requestDeviceAccess();
    store.getState().stop();
    discovery.resolve(createPermissionPlaceholders());

    await expect(request).resolves.toBe("cancelled");
    expect(mediaDevices.getUserMedia).not.toHaveBeenCalled();
    expect(store.getState().deviceDiscoveryStatus).toBe("idle");

    await store.getState().start();
    await expect(store.getState().requestDeviceAccess()).resolves.toBe(
      "granted",
    );
    expect(mediaDevices.getUserMedia).toHaveBeenCalledOnce();
  });

  it("releases a grant returned after stop without refreshing devices", async () => {
    const capture = Promise.withResolvers<MediaStream>();
    const tracks = [
      createTrack("audio", "microphone-1"),
      createTrack("video", "camera-1"),
    ];
    const { mediaDevices, store } = setup(
      createPermissionPlaceholders(),
      () => capture.promise,
    );
    await store.getState().start();
    const request = store.getState().requestDeviceAccess();
    await vi.waitFor(() =>
      expect(mediaDevices.getUserMedia).toHaveBeenCalledOnce(),
    );

    store.getState().stop();
    capture.resolve(createStream(tracks));

    await expect(request).resolves.toBe("cancelled");
    for (const track of tracks) expect(track.stop).toHaveBeenCalledOnce();
    expect(mediaDevices.enumerateDevices).toHaveBeenCalledOnce();
    expect(store.getState().deviceDiscoveryStatus).toBe("idle");
    expect(store.getState().localPublications).toEqual({});
  });

  it.each([false, true])(
    "releases capture while refresh is pending, with start called: %s",
    async (startSession) => {
      const refresh = Promise.withResolvers<MediaDeviceInfo[]>();
      const tracks = [
        createTrack("audio", "microphone-1"),
        createTrack("video", "camera-1"),
      ];
      const { mediaDevices, store } = setup(
        createPermissionPlaceholders(),
        async () => createStream(tracks),
      );
      vi.mocked(mediaDevices.enumerateDevices)
        .mockResolvedValueOnce(createPermissionPlaceholders())
        .mockReturnValueOnce(refresh.promise);
      if (startSession) await store.getState().start();
      const request = store.getState().requestDeviceAccess();
      await vi.waitFor(() =>
        expect(mediaDevices.enumerateDevices).toHaveBeenCalledTimes(2),
      );

      store.getState().stop();
      store.getState().stop();

      for (const track of tracks) expect(track.stop).toHaveBeenCalledOnce();
      refresh.resolve([NAMED_CAMERA, NAMED_MICROPHONE]);
      await expect(request).resolves.toBe("cancelled");
      for (const track of tracks) expect(track.stop).toHaveBeenCalledOnce();
      expect(store.getState().localPublications).toEqual({});
    },
  );

  it("refreshes the restarted session when a previous refresh was pending", async () => {
    const refresh = Promise.withResolvers<MediaDeviceInfo[]>();
    const track = createTrack("video", "camera-1");
    const { mediaDevices, store } = setup(
      createPermissionPlaceholders(),
      async () => createStream([track]),
    );
    vi.mocked(mediaDevices.enumerateDevices)
      .mockResolvedValueOnce(createPermissionPlaceholders())
      .mockReturnValueOnce(refresh.promise)
      .mockResolvedValue([NAMED_CAMERA, NAMED_MICROPHONE]);
    await store.getState().start();
    const first = store.getState().requestDeviceAccess();
    await vi.waitFor(() =>
      expect(mediaDevices.enumerateDevices).toHaveBeenCalledTimes(2),
    );

    store.getState().stop();
    await store.getState().start();
    const second = store.getState().requestDeviceAccess();
    expect(second).toBe(first);
    refresh.resolve([]);

    await expect(second).resolves.toBe("granted");
    expect(track.stop).toHaveBeenCalledOnce();
    expect(mediaDevices.getUserMedia).toHaveBeenCalledOnce();
    expect(store.getState().camera.devices).toEqual([
      { id: "camera-1", isDefault: false, label: "Studio Camera" },
    ]);
  });

  it("shows one prompt across a session restart in flight", async () => {
    const { mediaDevices, store } = setup(createPermissionPlaceholders());

    const first = store.getState().requestDeviceAccess();
    await store.getState().start();
    store.getState().stop();
    const second = store.getState().requestDeviceAccess();
    await store.getState().start();

    await expect(first).resolves.toBe("granted");
    await expect(second).resolves.toBe("granted");
    expect(mediaDevices.getUserMedia).toHaveBeenCalledOnce();
  });

  it("shares a pending browser prompt with the restarted session", async () => {
    const capture = Promise.withResolvers<MediaStream>();
    const track = createTrack("video", "camera-1");
    const { mediaDevices, store } = setup(
      createPermissionPlaceholders(),
      () => capture.promise,
    );
    await store.getState().start();
    const first = store.getState().requestDeviceAccess();
    await vi.waitFor(() =>
      expect(mediaDevices.getUserMedia).toHaveBeenCalledOnce(),
    );

    store.getState().stop();
    const second = store.getState().requestDeviceAccess();
    await store.getState().start();
    vi.mocked(mediaDevices.enumerateDevices).mockResolvedValue([NAMED_CAMERA]);
    capture.resolve(createStream([track]));

    expect(second).toBe(first);
    await expect(first).resolves.toBe("granted");
    expect(mediaDevices.getUserMedia).toHaveBeenCalledOnce();
    expect(track.stop).toHaveBeenCalledOnce();
    expect(store.getState().camera.devices).toEqual([
      { id: "camera-1", isDefault: false, label: "Studio Camera" },
    ]);
    expect(store.getState().localPublications).toEqual({});
  });
});

describe("video demand", () => {
  const GRACE = "participant-grace";
  const LIN = "participant-lin";

  // The store forwards demand once its queued microtask has run.
  const settleDemand = () => new Promise<void>(queueMicrotask);

  function cameraDemand(cameras: readonly (readonly [string, VideoLayer])[]) {
    return { camera: new Map(cameras), screen: new Map() };
  }

  function demandStore() {
    const { setVideoDemand, transport } = createTransport();
    const store = createMediaSessionStore({ mediaDevices: null, transport });
    return { demandVideo: store.getState().demandVideo, setVideoDemand };
  }

  it("asks for a person's screen apart from their camera", async () => {
    const { demandVideo, setVideoDemand } = demandStore();

    demandVideo(GRACE, "camera", "low");
    demandVideo(GRACE, "screen", "high");
    await settleDemand();

    expect(setVideoDemand.mock.calls).toEqual([
      [
        {
          camera: new Map([[GRACE, "low"]]),
          screen: new Map([[GRACE, "high"]]),
        },
      ],
    ]);
  });

  it("tells the transport every camera on screen in one demand", async () => {
    const { demandVideo, setVideoDemand } = demandStore();

    demandVideo(GRACE, "camera", "low");
    demandVideo(LIN, "camera", "low");
    await settleDemand();

    expect(setVideoDemand.mock.calls).toEqual([
      [
        cameraDemand([
          [GRACE, "low"],
          [LIN, "low"],
        ]),
      ],
    ]);
  });

  // React releases a tile's old ref before attaching the new one.
  it("changes a tile's layer without ever dropping its camera", async () => {
    const { demandVideo, setVideoDemand } = demandStore();
    const release = demandVideo(GRACE, "camera", "low");
    await settleDemand();

    release();
    demandVideo(GRACE, "camera", "high");
    await settleDemand();

    expect(setVideoDemand.mock.calls).toEqual([
      [cameraDemand([[GRACE, "low"]])],
      [cameraDemand([[GRACE, "high"]])],
    ]);
  });

  it("keeps the largest layer any tile asks for until the last one lets go", async () => {
    const { demandVideo, setVideoDemand } = demandStore();
    const releaseThumbnail = demandVideo(GRACE, "camera", "low");
    const releaseFocus = demandVideo(GRACE, "camera", "high");
    await settleDemand();

    releaseFocus();
    await settleDemand();
    releaseThumbnail();
    await settleDemand();

    expect(setVideoDemand.mock.calls).toEqual([
      [cameraDemand([[GRACE, "high"]])],
      [cameraDemand([[GRACE, "low"]])],
      [cameraDemand([])],
    ]);
  });

  describe("broadcast speaking", () => {
    async function connectedAdmin(
      getUserMedia: (
        constraints: MediaStreamConstraints,
      ) => Promise<MediaStream> = async () =>
        createStream([createTrack("audio", "microphone-1")]),
    ) {
      const harness = createTransport();
      const store = createMediaSessionStore({
        createMediaStream: () => createStream(),
        mediaDevices: createMediaDevices(getUserMedia),
        transport: harness.transport,
      });
      await store.getState().start();
      store.getState().connect();
      const callbacks = harness.connections[0]!;
      return { ...harness, callbacks, store };
    }

    it("turns the microphone on first, so it goes out on the member's own device", async () => {
      const { changes, setBroadcastSpeaking, store } = await connectedAdmin();

      expect(await store.getState().toggleBroadcastSpeaking()).toBeNull();

      expect(store.getState().microphone.desiredEnabled).toBe(true);
      expect(changes.at(-1)).toMatchObject({
        publication: { source: "microphone" },
        type: "added",
      });
      expect(setBroadcastSpeaking).toHaveBeenCalledExactlyOnceWith(true);
    });

    it("starts nothing when the microphone is refused", async () => {
      const { setBroadcastSpeaking, store } = await connectedAdmin(async () => {
        throw new DOMException("denied", "NotAllowedError");
      });

      expect(await store.getState().toggleBroadcastSpeaking()).toBe(
        "permission-denied",
      );
      expect(setBroadcastSpeaking).not.toHaveBeenCalled();
    });

    it("follows what the call reports, stops when on, and resets on stop", async () => {
      const { callbacks, setBroadcastSpeaking, store } = await connectedAdmin();
      await store.getState().toggleSource("microphone");

      callbacks.onBroadcastSpeakingChange("on");
      expect(store.getState().broadcastSpeaking).toBe("on");
      await store.getState().toggleBroadcastSpeaking();
      expect(setBroadcastSpeaking).toHaveBeenLastCalledWith(false);

      callbacks.onBroadcastSpeakingChange("failed");
      store.getState().stop();
      expect(store.getState().broadcastSpeaking).toBe("off");
    });

    it("does nothing before the session connects", async () => {
      const { setBroadcastSpeaking, transport } = createTransport();
      const store = createMediaSessionStore({ mediaDevices: null, transport });

      expect(await store.getState().toggleBroadcastSpeaking()).toBeNull();
      expect(setBroadcastSpeaking).not.toHaveBeenCalled();
    });
  });
});
