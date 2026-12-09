import { publicEnvironment } from "@/config/environment/public";
import { captureBrowserAnalyticsEvent } from "@/core/analytics/client";
import { ANALYTICS_EVENTS } from "@/core/analytics/events";

import { pinMediaUrl, readMediaOrigin } from "../connection-check/media-origin";
import {
  createBroadcastListener,
  withBroadcastListener,
} from "./broadcast-listener";
import { createCallMediaSession } from "./call-media-session";
import type { CallMediaSession } from "./contracts";
import { createLivekitBroadcastRoomTransport } from "./livekit-broadcast-room-transport";
import { createLivekitMeetingRoomTransport } from "./livekit-meeting-room-transport";

// Reads the origin per call: an invalid NEXT_PUBLIC_MEDIA_URL then fails the
// join (audio unavailable) instead of the whole Presence Session.
function pinToMediaOrigin(url: string) {
  const mediaOrigin = readMediaOrigin(publicEnvironment);
  return mediaOrigin ? pinMediaUrl(url, mediaOrigin) : undefined;
}

export function createBrowserCallMediaSession(
  refreshCall: () => boolean,
): CallMediaSession {
  const callMedia = createCallMediaSession({
    now: () => performance.now(),
    pinMediaUrl: pinToMediaOrigin,
    recordFirstAudioMilliseconds: (firstAudioMilliseconds, hearing) =>
      captureBrowserAnalyticsEvent(
        ANALYTICS_EVENTS.CAMPUS_PROXIMITY_AUDIO_READY,
        { first_audio_ms: firstAudioMilliseconds, hearing },
      ),
    recordFirstVideo: ({ connectionQuality, hearing, waitedMs }) =>
      captureBrowserAnalyticsEvent(
        ANALYTICS_EVENTS.CAMPUS_MEETING_VIDEO_READY,
        {
          connection_quality: connectionQuality,
          first_video_ms: waitedMs,
          hearing,
        },
      ),
    recordRecordingNoticeShown: ({ hearing, lateJoin }) =>
      captureBrowserAnalyticsEvent(
        ANALYTICS_EVENTS.CAMPUS_RECORDING_NOTICE_SHOWN,
        { hearing, late_join: lateJoin },
      ),
    recordScreenShareEnded: ({ durationMs, hearing, reason }) =>
      captureBrowserAnalyticsEvent(ANALYTICS_EVENTS.CAMPUS_SCREEN_SHARE_ENDED, {
        duration_ms: durationMs,
        hearing,
        reason,
      }),
    recordScreenShareReady: ({ connectionQuality, hearing, waitedMs }) =>
      captureBrowserAnalyticsEvent(ANALYTICS_EVENTS.CAMPUS_SCREEN_SHARE_READY, {
        connection_quality: connectionQuality,
        first_viewer_ms: waitedMs,
        hearing,
      }),
    refreshCall,
    roomTransport: createLivekitMeetingRoomTransport(),
  });
  return withBroadcastListener(
    callMedia,
    createBroadcastListener({
      pinMediaUrl: pinToMediaOrigin,
      roomTransport: createLivekitBroadcastRoomTransport(),
    }),
  );
}
