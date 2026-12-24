"use client";

import { cn } from "cn";
import { AnimatePresence, motion, useReducedMotionConfig } from "motion/react";
import type { CSSProperties, ReactNode } from "react";
import { useId } from "react";

import { EASE_IN_OUT, EASE_OUT } from "@/shared/motion";

import {
  meetingGridShape,
  splitAtCap,
  tileVideoLayer,
} from "../services/meeting/meeting";
import { browserMicrophoneLevelMeter } from "../services/microphone-level/browser-microphone-level";
import type { MicrophoneLevelMeter } from "../services/microphone-level/microphone-level-meter";
import type {
  MeetingParticipant,
  MeetingTile,
  MeetingTileLayout,
} from "../types/active-campus.types";
import {
  meetingFadeVariants,
  meetingPresenceProps,
  meetingScaleVariants,
  meetingStripVariants,
} from "./meeting-motion";
import {
  hasMicrophoneStatus,
  MeetingTileContent,
  tileNameOf,
} from "./meeting-tile-content";
import styles from "./meeting-tiles.module.css";

export type MeetingTileMotionConfig = Readonly<{
  durationMs: number;
}>;

export const DEFAULT_MEETING_TILE_MOTION = {
  durationMs: 260,
} satisfies MeetingTileMotionConfig;

const COMPACT_TILE_CAP = 4;

export interface MeetingTilesProps {
  layout: MeetingTileLayout;
  // Hears who is speaking; tests pass their own.
  levelMeter?: MicrophoneLevelMeter;
  localParticipantId: MeetingParticipant["id"];
  motionConfig?: MeetingTileMotionConfig;
  onShowAll: (shouldAnimate: boolean) => void;
  onTileActivate: (tile: MeetingTile, shouldAnimate: boolean) => void;
  shouldAnimate?: boolean;
  tiles: readonly MeetingTile[];
}

const OPACITY_DURATION_MS = 180;

function getLayoutTransition(
  motionConfig: MeetingTileMotionConfig,
  motionDisabled: boolean,
) {
  if (motionDisabled) {
    return { duration: 0 };
  }

  return { duration: motionConfig.durationMs / 1000, ease: EASE_IN_OUT };
}

function getOpacityTransition(motionDisabled: boolean) {
  return {
    duration: motionDisabled ? 0 : OPACITY_DURATION_MS / 1000,
    ease: EASE_OUT,
  };
}

const TRAY_REVEAL_MS = 200;

// Waits for the tiles to land: the section is still grid-sized until then, so
// a tray revealed any sooner would flash as a large panel behind them.
function trayRevealStyle({
  durationMs,
}: MeetingTileMotionConfig): CSSProperties {
  return {
    transitionProperty: "clip-path, opacity",
    transitionDuration: `${TRAY_REVEAL_MS}ms`,
    transitionTimingFunction: "var(--ease-out)",
    transitionDelay: `${durationMs}ms`,
  };
}

const backdropVariants = {
  hidden: (motionDisabled: boolean) => ({
    opacity: 0,
    transition: getOpacityTransition(motionDisabled),
  }),
  visible: (motionDisabled: boolean) => ({
    opacity: 1,
    transition: getOpacityTransition(motionDisabled),
  }),
};

function tileLabel(
  tile: MeetingTile,
  isExpanded: boolean,
  isFocused: boolean,
): string {
  const name = tileNameOf(tile);
  if (!isExpanded) return `Show expanded meeting view for ${name}`;
  return isFocused ? "Restore equal meeting view" : `Focus ${name}`;
}

function tileGeometryClassName(layout: MeetingTileLayout, isFocused: boolean) {
  if (layout.mode === "compact") return "aspect-video w-60 shrink-0";
  if (layout.focusedTileId === null) return styles.equalTile;
  return isFocused ? styles.stageTile : styles.railTile;
}

function tilesClassName(layout: MeetingTileLayout) {
  if (layout.mode === "compact") {
    return "relative z-1 flex items-center justify-center gap-1";
  }
  return cn(
    "size-full",
    layout.focusedTileId === null ? styles.equalTiles : styles.focusTiles,
  );
}

function gridShapeStyle(tileCount: number) {
  const { columns, rows } = meetingGridShape(tileCount);
  return { "--columns": columns, "--rows": rows } as CSSProperties;
}

export function MeetingTiles({
  layout,
  levelMeter = browserMicrophoneLevelMeter,
  localParticipantId,
  motionConfig = DEFAULT_MEETING_TILE_MOTION,
  onShowAll,
  onTileActivate,
  shouldAnimate = true,
  tiles,
}: MeetingTilesProps) {
  const reduceMotion = Boolean(useReducedMotionConfig());
  const statusIdPrefix = useId();
  const motionDisabled = !shouldAnimate || reduceMotion;
  const layoutTransition = getLayoutTransition(motionConfig, motionDisabled);
  const isExpanded = layout.mode === "expanded";
  const focusedTileId = isExpanded ? layout.focusedTileId : null;
  const { shown, remaining } = isExpanded
    ? { shown: tiles, remaining: 0 }
    : splitAtCap(tiles, COMPACT_TILE_CAP);
  const peopleCount = tiles.filter(({ kind }) => kind === "person").length;
  // A tile scales uniformly while it morphs; this holds the avatar and label at
  // their size instead of letting them pop to the tile's new scale.
  const wrapFallback = motionDisabled
    ? undefined
    : (fallback: ReactNode) => (
        <motion.div layout="position" transition={layoutTransition}>
          {fallback}
        </motion.div>
      );

  return (
    <>
      <AnimatePresence initial={false} custom={motionDisabled}>
        {isExpanded ? (
          <motion.div
            key="meeting-view-backdrop"
            aria-hidden="true"
            data-testid="meeting-view-backdrop"
            custom={motionDisabled}
            variants={backdropVariants}
            initial="hidden"
            animate="visible"
            exit="hidden"
            className="fixed inset-0 z-10 rounded-xl bg-neutral-950/25 backdrop-blur-sm"
          />
        ) : null}
      </AnimatePresence>

      <motion.div
        custom={reduceMotion}
        variants={meetingStripVariants}
        {...meetingPresenceProps}
        className="flex justify-center"
      >
        <motion.section
          aria-label="Meeting participant tiles"
          data-motion={motionDisabled ? "instant" : "animated"}
          layout={!motionDisabled}
          transition={layoutTransition}
          style={{ borderRadius: 18 }}
          className={cn(
            "flex",
            isExpanded
              ? cn(
                  styles.expanded,
                  "fixed inset-x-12 top-[10%] bottom-[max(12%,10rem)] z-20",
                )
              : "relative w-fit flex-col overflow-hidden p-1",
          )}
        >
          <div
            aria-hidden="true"
            data-surface-role="background"
            data-testid="meeting-strip-tray"
            style={
              isExpanded || motionDisabled
                ? undefined
                : trayRevealStyle(motionConfig)
            }
            className={cn(
              "bg-background pointer-events-none absolute inset-0",
              isExpanded ? styles.trayBehindTiles : styles.trayRevealed,
            )}
          />

          <motion.div
            layoutScroll
            style={isExpanded ? gridShapeStyle(shown.length) : undefined}
            className={tilesClassName(layout)}
          >
            <AnimatePresence
              initial={false}
              mode="popLayout"
              custom={reduceMotion}
            >
              {shown.map((tile) => {
                const isFocused = focusedTileId === tile.id;
                const statusId = `${statusIdPrefix}-${tile.id}-microphone`;

                return (
                  <motion.div
                    key={tile.id}
                    data-testid="meeting-tile"
                    layout={!motionDisabled}
                    transition={layoutTransition}
                    custom={reduceMotion}
                    variants={meetingFadeVariants}
                    {...meetingPresenceProps}
                    style={{ borderRadius: 12 }}
                    className={cn(
                      "has-[:focus-visible]:ring-border-focus overflow-hidden has-[:focus-visible]:ring-2",
                      tileGeometryClassName(layout, isFocused),
                    )}
                  >
                    <motion.div
                      custom={reduceMotion}
                      variants={meetingScaleVariants}
                      className="size-full"
                    >
                      <button
                        type="button"
                        aria-label={tileLabel(tile, isExpanded, isFocused)}
                        aria-pressed={isExpanded ? isFocused : undefined}
                        aria-describedby={
                          hasMicrophoneStatus(tile) ? statusId : undefined
                        }
                        onClick={(event) =>
                          onTileActivate(tile, event.detail > 0)
                        }
                        className="bg-surface relative size-full cursor-pointer appearance-none border-0 p-0 outline-none"
                      >
                        <MeetingTileContent
                          levelMeter={levelMeter}
                          localParticipantId={localParticipantId}
                          statusId={statusId}
                          tile={tile}
                          videoLayer={tileVideoLayer(layout, tile.id)}
                          wrapFallback={wrapFallback}
                        />
                      </button>
                    </motion.div>
                  </motion.div>
                );
              })}

              {remaining > 0 ? (
                <motion.button
                  key="more-participants"
                  type="button"
                  layout={!motionDisabled}
                  transition={layoutTransition}
                  custom={reduceMotion}
                  variants={meetingFadeVariants}
                  {...meetingPresenceProps}
                  aria-label={`Show all ${peopleCount} participants`}
                  onClick={(event) => onShowAll(event.detail > 0)}
                  style={{ borderRadius: 12 }}
                  className="bg-surface text-foreground-secondary focus-visible:ring-border-focus grid aspect-video w-24 shrink-0 cursor-pointer place-items-center text-sm font-medium outline-none focus-visible:ring-2"
                >
                  +{remaining}
                </motion.button>
              ) : null}
            </AnimatePresence>
          </motion.div>
        </motion.section>
      </motion.div>
    </>
  );
}
