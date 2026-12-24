"use client";

import { MicrophoneIcon } from "@phosphor-icons/react/dist/ssr/Microphone";
import { SpeakerHighIcon } from "@phosphor-icons/react/dist/ssr/SpeakerHigh";
import { StopIcon } from "@phosphor-icons/react/dist/ssr/Stop";
import { VideoCameraIcon } from "@phosphor-icons/react/dist/ssr/VideoCamera";
import { VideoCameraSlashIcon } from "@phosphor-icons/react/dist/ssr/VideoCameraSlash";
import { useCallback, useId } from "react";

import { useMountEffect } from "@/shared/lib/use-mount-effect";
import { Button } from "@/shared/ui/button";
import { Switch } from "@/shared/ui/switch";

import { useMicrophoneLevelRef } from "../../hooks/use-microphone-level-ref";
import { useSpeakerTest } from "../../hooks/use-speaker-test";
import type { CaptureSourceState } from "../../services/media-session/contracts";
import { useMediaSession } from "../../services/media-session/media-session-provider";
import { reportSpeakerResult } from "../media-error-feedback";
import { MediaPublicationOutput } from "../media-publication-output";
import { CaptureDeviceRow, type TestControls } from "./capture-device-row";
import { DeviceRow, DeviceSelect, FIELD_BUTTON, Problem } from "./device-row";
import { SettingsSectionHeading, SettingsSwitchRow } from "./settings-row";

// Shows the test capture without publishing it.
function TestVideo({ track }: { track: MediaStreamTrack }) {
  const videoRef = useCallback(
    (element: HTMLVideoElement | null) => {
      if (!element) return;
      element.srcObject = new MediaStream([track]);
      return () => {
        element.srcObject = null;
      };
    },
    [track],
  );

  return (
    <video
      ref={videoRef}
      aria-label="Camera preview"
      autoPlay
      muted
      playsInline
      className="size-full -scale-x-100 object-cover"
    />
  );
}

// The call's own camera when it is on; otherwise a preview the member starts
// from the frame itself.
function CameraPreview({
  camera,
  test,
}: {
  camera: CaptureSourceState;
  test: TestControls;
}) {
  const publication = useMediaSession(
    (state) => state.localPublications.camera,
  );
  const isCallCameraOn = Boolean(
    publication?.enabled && publication.track.readyState === "live",
  );
  const cannotPreview = camera.error === "unsupported";

  return (
    <figure className="bg-surface relative m-0 aspect-[2/1] overflow-hidden rounded-xl">
      {isCallCameraOn ? (
        <MediaPublicationOutput
          fallbackLabel="Camera on"
          label="Camera preview"
          videoPublication={publication}
        />
      ) : test.track ? (
        <>
          <TestVideo track={test.track} />
          <Button
            type="button"
            size="sm"
            variant="secondary"
            className="bg-background/80 text-foreground hover:bg-background absolute top-3 right-3 backdrop-blur-sm"
            onClick={test.stop}
          >
            <StopIcon aria-hidden weight="fill" data-icon="inline-start" />
            Stop preview
          </Button>
        </>
      ) : (
        <div className="text-foreground-secondary flex size-full flex-col items-center justify-center gap-3 text-sm">
          <VideoCameraSlashIcon
            aria-hidden
            className="text-icon-muted size-7"
          />
          <Button
            type="button"
            variant="outline"
            className={FIELD_BUTTON}
            disabled={test.isStarting || cannotPreview}
            onClick={test.start}
          >
            <VideoCameraIcon aria-hidden data-icon="inline-start" />
            {test.isStarting ? "Starting camera…" : "Preview camera"}
          </Button>
        </div>
      )}
      {isCallCameraOn ? (
        <figcaption className="bg-background/80 text-foreground absolute bottom-3 left-3 rounded-full px-2.5 py-1 text-xs backdrop-blur-sm">
          On in the call
        </figcaption>
      ) : null}
    </figure>
  );
}

const LEVEL_SEGMENTS =
  "[mask-image:repeating-linear-gradient(90deg,#000_0_5px,transparent_5px_8px)]";

// The fill follows --mic-level, which the meter writes straight to the
// element every frame, so the level never re-renders React. It stays shown
// with reduced motion: it is how the member checks they can be heard.
function MicrophoneLevel({ track }: { track: MediaStreamTrack | null }) {
  const levelRef = useMicrophoneLevelRef(track);

  return (
    <div
      ref={levelRef}
      aria-hidden
      className={`bg-border relative h-2 w-full overflow-hidden ${LEVEL_SEGMENTS}`}
    >
      <div className="bg-secondary absolute inset-y-0 left-0 w-[calc(var(--mic-level,0)*100%)]" />
    </div>
  );
}

function MicrophoneCheck({
  microphone,
  test,
}: {
  microphone: CaptureSourceState;
  test: TestControls;
}) {
  const isCallMicrophoneOn = Boolean(microphone.track?.enabled);
  const isListening = isCallMicrophoneOn || test.track !== null;

  return (
    <div className="flex flex-col gap-2">
      <MicrophoneLevel
        track={isCallMicrophoneOn ? microphone.track : test.track}
      />
      <p className="text-foreground-secondary text-sm" aria-live="polite">
        {isListening
          ? "Speak: the bar moves when Campus can hear you."
          : "Check your microphone before you join a room."}
      </p>
    </div>
  );
}

function MicrophoneTestButton({
  microphone,
  test,
}: {
  microphone: CaptureSourceState;
  test: TestControls;
}) {
  return (
    <Button
      type="button"
      variant="outline"
      className={FIELD_BUTTON}
      aria-label={test.track ? "Stop microphone test" : "Test microphone"}
      disabled={test.isStarting || microphone.error === "unsupported"}
      onClick={test.track ? test.stop : test.start}
    >
      {test.track ? (
        <StopIcon aria-hidden weight="fill" data-icon="inline-start" />
      ) : (
        <MicrophoneIcon aria-hidden data-icon="inline-start" />
      )}
      {test.track ? "Stop" : "Test"}
    </Button>
  );
}

export function AudioVideoSettings() {
  const output = useMediaSession((state) => state.output);
  const refreshDevices = useMediaSession((state) => state.refreshDevices);
  const selectOutputDevice = useMediaSession(
    (state) => state.selectOutputDevice,
  );
  const chooseAudioOutput = useMediaSession((state) => state.chooseAudioOutput);
  const speakerTest = useSpeakerTest(output.selectedDeviceId);
  const speakerId = useId();
  const micOffId = useId();
  const cameraOffId = useId();
  const noiseId = useId();

  // Devices plugged in since the last look show up when Settings opens.
  useMountEffect(() => {
    void refreshDevices();
  });

  async function chooseSpeaker() {
    reportSpeakerResult(await chooseAudioOutput());
  }

  return (
    <>
      <SettingsSectionHeading
        title="Audio & video"
        description="The devices Campus uses when you join a room or a meeting. Tests stay on this device."
      />

      <div className="border-border border-t">
        <CaptureDeviceRow
          source="camera"
          title="Camera"
          description="What people see when your camera is on."
        >
          {({ device, select, test }) => (
            <>
              <CameraPreview camera={device} test={test} />
              {select}
            </>
          )}
        </CaptureDeviceRow>

        <CaptureDeviceRow
          source="microphone"
          title="Microphone"
          description="How people hear you."
        >
          {({ device, select, test }) => (
            <>
              <div className="flex gap-2">
                {select}
                {device.track?.enabled ? null : (
                  <MicrophoneTestButton microphone={device} test={test} />
                )}
              </div>
              <MicrophoneCheck microphone={device} test={test} />
            </>
          )}
        </CaptureDeviceRow>

        <DeviceRow
          htmlFor={speakerId}
          title="Speaker"
          description="Where you hear the room."
        >
          <div className="flex gap-2">
            <DeviceSelect
              id={speakerId}
              devices={output.devices}
              selectedDeviceId={output.selectedDeviceId}
              emptyLabel="System default speaker"
              onSelect={selectOutputDevice}
            />
            <Button
              type="button"
              variant="outline"
              className={FIELD_BUTTON}
              aria-label="Play test sound"
              disabled={speakerTest.status === "playing"}
              onClick={speakerTest.play}
            >
              <SpeakerHighIcon aria-hidden data-icon="inline-start" />
              {speakerTest.status === "playing" ? "Playing…" : "Test"}
            </Button>
          </div>
          {output.supportsSelection ? (
            <Button
              type="button"
              variant="link"
              className="h-auto self-start p-0"
              onClick={() => void chooseSpeaker()}
            >
              Choose another speaker…
            </Button>
          ) : null}
          {speakerTest.status === "failed" ? (
            <Problem>
              Couldn&apos;t play the test sound on this speaker.
            </Problem>
          ) : null}
        </DeviceRow>
      </div>

      {/* Joining muted is not built yet, and capture always suppresses noise:
          these switches show the settings without changing them. */}
      <h4 className="mt-8 mb-1 text-sm font-semibold">When you join</h4>
      <div>
        <SettingsSwitchRow
          htmlFor={micOffId}
          label="Join with microphone off"
          description="Coming soon: rooms and meetings will start with you muted."
          control={<Switch id={micOffId} checked={false} disabled />}
        />
        <SettingsSwitchRow
          htmlFor={cameraOffId}
          label="Join with camera off"
          description="Coming soon: your camera will stay off until you turn it on."
          control={<Switch id={cameraOffId} checked={false} disabled />}
        />
        <SettingsSwitchRow
          htmlFor={noiseId}
          label="Noise suppression"
          description="Always on: filters out keyboard and background noise."
          control={<Switch id={noiseId} checked disabled />}
        />
      </div>
    </>
  );
}
