import { type UploadProblem, uploadProblemMessage } from "@/core/uploads";

import type { AttachProblem } from "./chat-attachment-api.adapter";
import { CHAT_LINE_MAX_LENGTH } from "./send-line";

export const NO_CALL_SPACE_MESSAGE =
  "Files can be sent in meeting spaces, not in the corridors.";
export const MOVED_SPACE_MESSAGE =
  "You moved to another space, so your file wasn't sent.";
export const LONG_CAPTION_MESSAGE = `Shorten your message to ${CHAT_LINE_MAX_LENGTH} characters, then add the file again.`;

export function uploadMessage(problem: UploadProblem): string | undefined {
  return uploadProblemMessage(problem, {
    noun: "file",
    formats: "an image, PDF, Word, Excel or PowerPoint file",
  });
}

export const ATTACH_MESSAGES: Record<AttachProblem, string | undefined> = {
  "no-call": "Files can be sent while a call is going on in this space.",
  "not-allowed": "You can't send files in this space.",
  "not-sent": "Your file didn't finish uploading. Try again.",
  "signed-out": undefined,
  unavailable:
    "We couldn't send your file. Check your connection and try again.",
};
