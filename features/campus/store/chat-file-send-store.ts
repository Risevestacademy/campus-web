"use client";

import { browserApi } from "@/core/api/client/browser";
import { SIGN_IN_PATH } from "@/core/navigation";
import { ownSpaceKeyOf, presenceFor } from "@/core/presence";
import { uploadMedia } from "@/core/uploads";
import { replaceDocument } from "@/shared/lib/document-navigation";

import { attachToCall } from "../services/chat/chat-attachment-api.adapter";
import {
  ATTACH_MESSAGES,
  LONG_CAPTION_MESSAGE,
  MOVED_SPACE_MESSAGE,
  NO_CALL_SPACE_MESSAGE,
  uploadMessage,
} from "../services/chat/file-send-messages";
import {
  isRefusal,
  sayLine,
  SEND_REFUSALS,
  sendReadiness,
} from "../services/chat/send-line";
import { getChatDraft, setChatDraft } from "./chat-panel-store";

export type FileSendActivity =
  | { kind: "idle" }
  | { kind: "uploading"; fileName: string; progress: number }
  | { kind: "attaching"; fileName: string };

export type FileSend = Readonly<{
  activity: FileSendActivity;
  // Why the last file did not go, until the member types or tries again.
  problem?: string;
}>;

const IDLE: FileSend = { activity: { kind: "idle" } };

// The file a member is sending, per cohort and outside React: the composer
// leaves the screen when they change tab or close the panel, and the upload
// does not. Its progress and Cancel are there when they come back, and a second
// file waits its turn. Kept in memory only.
const sends = new Map<string, FileSend>();
const uploads = new Map<string, AbortController>();
const listeners = new Set<() => void>();

function publish(cohortId: string, next: FileSend): void {
  sends.set(cohortId, next);
  listeners.forEach((listener) => listener());
}

export function subscribeToFileSends(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function getFileSend(cohortId: string): FileSend {
  return sends.get(cohortId) ?? IDLE;
}

export function setFileProblem(cohortId: string, problem?: string): void {
  const { activity, problem: current } = getFileSend(cohortId);
  if (problem !== current) publish(cohortId, { activity, problem });
}

export function cancelFileSend(cohortId: string): void {
  uploads.get(cohortId)?.abort();
}

export function resetFileSends(): void {
  uploads.forEach((upload) => upload.abort());
  uploads.clear();
  sends.clear();
  listeners.forEach((listener) => listener());
}

// Why a file picked in one space must not go on.
type Halt = "cancelled" | "moved" | "not-ready" | "no-call";

const HALT_MESSAGES: Record<Halt, string | undefined> = {
  cancelled: undefined,
  moved: MOVED_SPACE_MESSAGE,
  "not-ready": SEND_REFUSALS["not-ready"],
  "no-call": ATTACH_MESSAGES["no-call"],
};

// The space's id also goes while the member stands still (a reconnect, or the
// call ending), so only a change of space says they moved.
function haltOf(
  cohortId: string,
  picked: Readonly<{ spaceKey: string | null; spaceId: string }>,
  signal: AbortSignal,
): Halt | null {
  if (signal.aborted) return "cancelled";
  const presence = presenceFor(cohortId).getState();
  if (ownSpaceKeyOf(presence) !== picked.spaceKey) return "moved";
  if (!presence.synced) return "not-ready";
  return presence.spaceId === picked.spaceId ? null : "no-call";
}

// Sends a file to the member's space: uploads it, ties it to the space's call,
// then says it in chat with whatever is in the box by then as its caption. A
// file goes only where there is a call (a meeting space, not the corridors) and
// when a line could go out, which is checked before any work is done, so nobody
// waits for an upload that could not be said. The member can walk on while it
// uploads, so where they stand is read again before the file is tied to a call
// and again before it is said.
export async function sendChatFile(
  cohortId: string,
  file: File,
): Promise<boolean> {
  if (getFileSend(cohortId).activity.kind !== "idle") return false;

  function end(problem?: string): false {
    uploads.delete(cohortId);
    publish(cohortId, { activity: IDLE.activity, problem });
    return false;
  }
  function signOut(): false {
    replaceDocument(SIGN_IN_PATH);
    return end();
  }

  const presence = presenceFor(cohortId).getState();
  const { spaceId } = presence;
  if (spaceId === null) return end(NO_CALL_SPACE_MESSAGE);
  const ready = sendReadiness(cohortId);
  if (ready !== "ready") return end(SEND_REFUSALS[ready]);

  const picked = { spaceKey: ownSpaceKeyOf(presence), spaceId };
  const controller = new AbortController();
  const { signal } = controller;
  uploads.set(cohortId, controller);
  const uploading = (progress: number) =>
    publish(cohortId, {
      activity: { kind: "uploading", fileName: file.name, progress },
    });

  try {
    uploading(0);
    const uploaded = await uploadMedia({
      api: browserApi,
      kind: "call_chat_attachment",
      file,
      fileName: file.name,
      signal,
      onProgress: uploading,
    });
    if (uploaded.kind === "problem") {
      return uploaded.problem.kind === "signed-out"
        ? signOut()
        : end(uploadMessage(uploaded.problem));
    }

    const beforeAttach = haltOf(cohortId, picked, signal);
    if (beforeAttach) return end(HALT_MESSAGES[beforeAttach]);

    publish(cohortId, {
      activity: { kind: "attaching", fileName: file.name },
    });
    const attached = await attachToCall(
      browserApi,
      { cohortId, mediaId: uploaded.mediaId, spaceId },
      signal,
    );
    // A cancelled request fails like any other, and needs no words.
    if (signal.aborted) return end();
    if (attached.kind === "problem") {
      return attached.problem === "signed-out"
        ? signOut()
        : end(ATTACH_MESSAGES[attached.problem]);
    }

    const beforeSend = haltOf(cohortId, picked, signal);
    if (beforeSend) return end(HALT_MESSAGES[beforeSend]);

    // The box is read now, not when the file was picked, so what was typed
    // during the upload goes once, with the file, and is not left to repeat.
    const outcome = sayLine(
      cohortId,
      getChatDraft(cohortId),
      attached.attachment,
    );
    if (outcome === "sent") {
      setChatDraft(cohortId, "");
      end();
      return true;
    }
    if (outcome === "too-long") return end(LONG_CAPTION_MESSAGE);
    return end(isRefusal(outcome) ? SEND_REFUSALS[outcome] : undefined);
  } catch (error) {
    end();
    throw error;
  }
}
