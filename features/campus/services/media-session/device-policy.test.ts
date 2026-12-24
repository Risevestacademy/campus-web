import { describe, expect, it } from "vitest";

import { createInitialCaptureState } from "./capture-policy";
import { getErrorCode, withDiscoveredDevices } from "./device-policy";

// The store's suite reaches the rest of both policy files through the session.
describe("getErrorCode", () => {
  it.each([
    [
      "a capture the browser aborted",
      new DOMException("", "AbortError"),
      "device-unreadable",
    ],
    [
      "a DOM error with a name it does not know",
      new DOMException("", "DataError"),
      "unknown",
    ],
    ["an error that is not a DOM error", new Error("boom"), "unknown"],
  ] as const)("reads %s as %s", (_, error, code) => {
    expect(getErrorCode(error)).toBe(code);
  });
});

describe("withDiscoveredDevices", () => {
  it("keeps the selection when the missing device is listed again", () => {
    const unplugged = {
      ...createInitialCaptureState(false, "usb-camera"),
      error: "device-unavailable",
      status: "unavailable",
    } as const;

    const recovered = withDiscoveredDevices(
      unplugged,
      [{ id: "usb-camera", isDefault: false, label: "USB camera" }],
      false,
    );

    expect(recovered).toMatchObject({
      error: null,
      selectedDeviceId: "usb-camera",
      status: "disabled",
    });
  });
});
