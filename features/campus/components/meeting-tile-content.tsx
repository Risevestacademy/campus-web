"use client";

import { MicrophoneIcon } from "@phosphor-icons/react/dist/ssr/Microphone";
import { MicrophoneSlashIcon } from "@phosphor-icons/react/dist/ssr/MicrophoneSlash";
import type { ComponentProps } from "react";

import { useMicrophoneLevelRef } from "../hooks/use-microphone-level-ref";
import { useVideoDemandRef } from "../hooks/use-video-demand-ref";
import type { VideoLayer } from "../services/media-session/contracts";
import { useMediaSession } from "../services/media-session/media-session-provider";
import type { MicrophoneLevelMeter } from "../services/microphone-level/microphone-level-meter";
import { OWN_NAME } from "../services/own-name";
import type {
  MeetingParticipant,
  MeetingTile,
} from "../types/active-campus.types";
import { MediaPublicationOutput } from "./media-publication-output";

type FallbackMotionProps = Pick<
  ComponentProps<typeof MediaPublicationOutput>,
  "wrapFallback"
>;

type ParticipantMediaProps = FallbackMotionProps &
  Readonly<{ participant: MeetingParticipant }>;

type RemoteMediaProps = ParticipantMediaProps &
  Readonly<{ videoLayer: VideoLayer }>;

const OWN_SCREEN_NAME = "Your screen";

// Only while video shows, so a waiting tile's label keeps its contrast.
const SCREEN_LETTERBOX_CLASS_NAME = "data-[video-state=visible]:bg-neutral-950";

const screenNameOf = ({ name }: MeetingParticipant) => `${name}'s screen`;

function LocalParticipantMedia({
  wrapFallback,
  participant,
}: ParticipantMediaProps) {
  const videoPublication = useMediaSession(
    (state) => state.localPublications.camera,
  );

  return (
    <MediaPublicationOutput
      fallbackClassName={participant.avatarClassName}
      fallbackInitials={participant.initial}
      wrapFallback={wrapFallback}
      label={`${participant.name} video`}
      videoPublication={videoPublication}
    />
  );
}

function RemoteParticipantMedia({
  wrapFallback,
  participant,
  videoLayer,
}: RemoteMediaProps) {
  const videoPublication = useMediaSession(
    (state) => state.remotePublications[participant.id]?.camera,
  );
  const demandRef = useVideoDemandRef(participant.id, "camera", videoLayer);

  return (
    <MediaPublicationOutput
      ref={demandRef}
      fallbackClassName={participant.avatarClassName}
      fallbackInitials={participant.initial}
      wrapFallback={wrapFallback}
      label={`${participant.name} video`}
      videoPublication={videoPublication}
    />
  );
}

function ScreenShareMedia({
  wrapFallback,
  participant,
  videoLayer,
}: RemoteMediaProps) {
  const videoPublication = useMediaSession(
    (state) => state.remotePublications[participant.id]?.screen,
  );
  const demandRef = useVideoDemandRef(participant.id, "screen", videoLayer);

  return (
    <MediaPublicationOutput
      ref={demandRef}
      className={SCREEN_LETTERBOX_CLASS_NAME}
      fallbackLabel={screenNameOf(participant)}
      wrapFallback={wrapFallback}
      fit="contain"
      label={screenNameOf(participant)}
      videoPublication={videoPublication}
    />
  );
}

function OwnScreenMedia({ wrapFallback }: FallbackMotionProps) {
  const videoPublication = useMediaSession(({ screenShare }) =>
    screenShare.status === "sharing" ? screenShare.publication : undefined,
  );

  return (
    <MediaPublicationOutput
      className={SCREEN_LETTERBOX_CLASS_NAME}
      fallbackLabel={OWN_SCREEN_NAME}
      wrapFallback={wrapFallback}
      fit="contain"
      label={OWN_SCREEN_NAME}
      videoPublication={videoPublication}
    />
  );
}

type ParticipantVoiceProps = FallbackMotionProps &
  Readonly<{
    isLocal: boolean;
    levelMeter: MicrophoneLevelMeter;
    participant: MeetingParticipant;
    // Describes the tile's button, whose label alone would hide this.
    statusId: string;
  }>;

// A person's name and whether their microphone is on, over their video or
// avatar, and a glow while they speak. The level is read from the audio
// itself, so a muted microphone never glows.
function ParticipantVoice({
  isLocal,
  levelMeter,
  participant,
  statusId,
  wrapFallback = (nameplate) => nameplate,
}: ParticipantVoiceProps) {
  const microphone = useMediaSession((state) =>
    isLocal
      ? state.localPublications.microphone
      : state.remotePublications[participant.id]?.microphone,
  );
  const live = microphone?.enabled === true;
  const levelRef = useMicrophoneLevelRef(
    live ? microphone.track : null,
    levelMeter,
  );
  const MicIcon = live ? MicrophoneIcon : MicrophoneSlashIcon;

  return (
    <>
      <span
        ref={levelRef}
        aria-hidden="true"
        data-testid="speaking-glow"
        className="pointer-events-none absolute inset-0 rounded-[12px] opacity-0 shadow-[inset_0_0_0_2px_var(--color-success),inset_0_0_18px_color-mix(in_oklab,var(--color-success)_50%,transparent)] transition-opacity duration-150 data-[speaking=true]:opacity-100 motion-reduce:transition-none"
      />
      <span className="pointer-events-none absolute inset-x-0 bottom-0 flex p-1.5">
        {wrapFallback(
          <span className="flex max-w-full min-w-0 items-center gap-1 rounded-full bg-black py-0.5 pr-2 pl-1.5 text-xs text-white">
            <MicIcon
              aria-hidden="true"
              data-microphone={live ? "on" : "off"}
              className="data-[microphone=off]:text-error data-[microphone=on]:text-success size-3.5 shrink-0"
            />
            <span id={statusId} className="sr-only">
              {live ? "Microphone on" : "Microphone off"}
            </span>
            <span className="truncate">
              {isLocal ? OWN_NAME : participant.name}
            </span>
          </span>,
        )}
      </span>
    </>
  );
}

export function tileNameOf({ kind, participant }: MeetingTile): string {
  if (kind === "own-screen") return OWN_SCREEN_NAME;
  return kind === "screen" ? screenNameOf(participant) : participant.name;
}

// The tile's button is described by this status, so both read one rule.
export function hasMicrophoneStatus(tile: MeetingTile): boolean {
  return tile.kind === "person";
}

type TileMediaProps = FallbackMotionProps &
  Readonly<{
    localParticipantId: MeetingParticipant["id"];
    tile: MeetingTile;
    videoLayer: VideoLayer;
  }>;

function TileMedia({
  wrapFallback,
  localParticipantId,
  tile,
  videoLayer,
}: TileMediaProps) {
  const { kind, participant } = tile;
  if (kind === "own-screen") {
    return <OwnScreenMedia wrapFallback={wrapFallback} />;
  }
  if (kind === "screen") {
    return (
      <ScreenShareMedia
        wrapFallback={wrapFallback}
        participant={participant}
        videoLayer={videoLayer}
      />
    );
  }
  return participant.id === localParticipantId ? (
    <LocalParticipantMedia
      wrapFallback={wrapFallback}
      participant={participant}
    />
  ) : (
    <RemoteParticipantMedia
      wrapFallback={wrapFallback}
      participant={participant}
      videoLayer={videoLayer}
    />
  );
}

type MeetingTileContentProps = FallbackMotionProps &
  Readonly<{
    levelMeter: MicrophoneLevelMeter;
    localParticipantId: MeetingParticipant["id"];
    statusId: string;
    tile: MeetingTile;
    videoLayer: VideoLayer;
  }>;

export function MeetingTileContent({
  levelMeter,
  localParticipantId,
  statusId,
  tile,
  videoLayer,
  wrapFallback,
}: MeetingTileContentProps) {
  return (
    <>
      <TileMedia
        wrapFallback={wrapFallback}
        localParticipantId={localParticipantId}
        tile={tile}
        videoLayer={videoLayer}
      />
      {hasMicrophoneStatus(tile) ? (
        <ParticipantVoice
          wrapFallback={wrapFallback}
          isLocal={tile.participant.id === localParticipantId}
          levelMeter={levelMeter}
          participant={tile.participant}
          statusId={statusId}
        />
      ) : null}
    </>
  );
}
