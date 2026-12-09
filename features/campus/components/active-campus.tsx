import type { ReactNode } from "react";

import { BroadcastStatus } from "./broadcast-status";
import { CampusControlBar } from "./campus-control-bar";
import type { CampusViewer } from "./campus-shell/feedback-layer";
import { ChatPanel } from "./chat/chat-panel";
import { MeetingOverlay } from "./meeting-overlay";
import { RecordingStatus } from "./recording-status";
import { ScreenShareStatus } from "./screen-share-status";
import { WalkStatus } from "./walk-status";
import { WorldConnectionStatus } from "./world-connection-status";

export function ActiveCampus({
  children,
  cohortId,
  viewer,
  zoomControls,
}: {
  children: ReactNode;
  cohortId: string;
  viewer: CampusViewer;
  zoomControls: ReactNode;
}) {
  return (
    <div className="flex min-w-0 flex-1 gap-1.5">
      {/* Layout containment anchors the expanded meeting view's fixed layers
          to this frame, so they never spread over the chat panel. */}
      <div className="bg-cobalt-500/10 grid flex-1 grid-rows-[auto_1fr_auto] rounded-xl contain-layout">
        <div className="relative z-1">
          <aside
            id="top-actions"
            className="absolute inset-x-0 top-0 grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-start gap-1.5 p-2.5"
          >
            <MeetingOverlay cohortId={cohortId} />
          </aside>
        </div>

        {children}

        <div className="relative z-1">
          <aside
            id="bottom-actions"
            aria-label="Campus controls"
            data-layout-anchor="campus-controls"
            className="absolute inset-x-0 bottom-0 p-2.5"
          >
            <div className="absolute inset-x-0 bottom-full flex flex-col items-center gap-1.5">
              <WorldConnectionStatus />
              <BroadcastStatus cohortId={cohortId} />
              <RecordingStatus />
              <ScreenShareStatus cohortId={cohortId} />
              <WalkStatus cohortId={cohortId} hint="Or press an arrow key" />
            </div>
            <CampusControlBar
              cohortId={cohortId}
              viewer={viewer}
              zoomControls={zoomControls}
            />
          </aside>
        </div>
      </div>
      <ChatPanel key={cohortId} cohortId={cohortId} />
    </div>
  );
}
