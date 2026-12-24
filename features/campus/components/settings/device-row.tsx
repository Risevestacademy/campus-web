import type { ReactNode } from "react";

import { Label } from "@/shared/ui/label";
import { NativeSelect } from "@/shared/ui/native-select";

import type { MediaDeviceOption } from "../../services/media-session/contracts";

// Sits beside a select, so it matches the select's height, border and text.
export const FIELD_BUTTON =
  "border-input bg-popover h-11 shrink-0 rounded-lg px-4 text-sm font-medium dark:bg-input/30";

export function Problem({ children }: { children: ReactNode }) {
  return (
    <p role="alert" className="text-error-foreground text-sm">
      {children}
    </p>
  );
}

// One device: its name and purpose on the left, its controls on the right,
// ruled off like the switch rows below. Stacks on narrow screens.
export function DeviceRow({
  children,
  description,
  htmlFor,
  title,
}: {
  children: ReactNode;
  description: string;
  htmlFor: string;
  title: string;
}) {
  return (
    <div className="border-border grid gap-x-8 gap-y-3 border-b py-5 sm:grid-cols-[minmax(0,10rem)_minmax(0,1fr)]">
      <div className="flex flex-col gap-1">
        <Label htmlFor={htmlFor} className="text-[15px] font-semibold">
          {title}
        </Label>
        <p className="text-foreground-secondary text-sm">{description}</p>
      </div>
      <div className="flex min-w-0 flex-col gap-3">{children}</div>
    </div>
  );
}

export function DeviceSelect({
  devices,
  emptyLabel,
  id,
  noticeId,
  onSelect,
  selectedDeviceId,
  unavailable,
}: {
  devices: readonly MediaDeviceOption[];
  emptyLabel: string;
  id: string;
  noticeId?: string;
  onSelect: (deviceId: string) => void;
  selectedDeviceId: string;
  unavailable?: boolean;
}) {
  const hasDevices = devices.length > 0;
  // With nothing chosen yet the browser uses its default device, so the
  // list shows that one rather than asking.
  const shownDeviceId = devices.some(
    ({ id: device }) => device === selectedDeviceId,
  )
    ? selectedDeviceId
    : ((devices.find(({ isDefault }) => isDefault) ?? devices[0])?.id ?? "");

  return (
    <NativeSelect
      id={id}
      disabled={!hasDevices || unavailable}
      aria-describedby={noticeId}
      value={shownDeviceId}
      onChange={(event) => onSelect(event.target.value)}
    >
      {hasDevices ? (
        devices.map((device) => (
          <option key={device.id} value={device.id}>
            {device.label}
          </option>
        ))
      ) : (
        <option value="">{emptyLabel}</option>
      )}
    </NativeSelect>
  );
}
