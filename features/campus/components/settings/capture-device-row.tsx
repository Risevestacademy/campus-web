"use client";

import { type ReactNode, useId } from "react";

import { type DeviceTest, useDeviceTest } from "../../hooks/use-device-test";
import type {
  CaptureSource,
  CaptureSourceState,
  DeviceDiscoveryStatus,
} from "../../services/media-session/contracts";
import { useMediaSession } from "../../services/media-session/media-session-provider";
import {
  describeBlockedAccess,
  describeSourceFailure,
  reportSwitchResult,
} from "../media-error-feedback";
import { DeviceRow, DeviceSelect, Problem } from "./device-row";

export type TestControls = ReturnType<typeof useDeviceTest>;

type CaptureControls = Readonly<{
  device: CaptureSourceState;
  // The row's device list, for the caller to place among its own controls.
  select: ReactNode;
  test: TestControls;
}>;

// Why a device can't be listed or tested, when that is the case.
function captureNotice(
  source: CaptureSource,
  state: CaptureSourceState,
): string | null {
  if (state.error === "unsupported") {
    return `This browser can't use a ${source}.`;
  }
  if (state.error === "permission-denied" && !state.track) {
    const blocked = describeBlockedAccess(source);
    return `${blocked.title}. ${blocked.description}`;
  }
  return null;
}

function testFailure(source: CaptureSource, test: DeviceTest) {
  if (!test.error) return null;
  const failure = describeSourceFailure(source, test.error);
  return `${failure.title}. ${failure.description}`;
}

function emptyLabelOf(
  source: CaptureSource,
  device: CaptureSourceState,
  discovery: DeviceDiscoveryStatus,
): string {
  if (discovery === "idle" || discovery === "loading") {
    return `Looking for ${source}s…`;
  }
  if (discovery === "failed") return `No ${source}s available right now`;
  if (device.devicesRequirePermission) {
    return `Allow ${source} access to choose one`;
  }
  return `No ${source}s found`;
}

// The label, notice and failure are wired here once, so a camera and a
// microphone row can only differ in the controls they place.
export function CaptureDeviceRow({
  children,
  description,
  source,
  title,
}: {
  children: (controls: CaptureControls) => ReactNode;
  description: string;
  source: CaptureSource;
  title: string;
}) {
  const device = useMediaSession((state) => state[source]);
  const discovery = useMediaSession((state) => state.deviceDiscoveryStatus);
  const selectInputDevice = useMediaSession((state) => state.selectInputDevice);
  const test = useDeviceTest(source);
  const selectId = useId();
  const noticeId = useId();
  const notice = captureNotice(source, device);
  const failure = testFailure(source, test);

  async function select(deviceId: string) {
    const hadActiveTrack = Boolean(device.track);
    const error = await selectInputDevice(source, deviceId);
    reportSwitchResult(source, error, hadActiveTrack);
    test.restartIfRunning();
  }

  return (
    <DeviceRow htmlFor={selectId} title={title} description={description}>
      {children({
        device,
        test,
        select: (
          <DeviceSelect
            id={selectId}
            devices={device.devices}
            selectedDeviceId={device.selectedDeviceId}
            emptyLabel={emptyLabelOf(source, device, discovery)}
            unavailable={Boolean(notice)}
            noticeId={notice ? noticeId : undefined}
            onSelect={(deviceId) => void select(deviceId)}
          />
        ),
      })}
      {notice ? (
        <p id={noticeId} className="text-foreground-secondary text-sm">
          {notice}
        </p>
      ) : null}
      {failure ? <Problem>{failure}</Problem> : null}
    </DeviceRow>
  );
}
