import type { Route } from "next";
import { usePathname, useRouter } from "next/navigation";
import { useRef, useState } from "react";

import { browserApi } from "@/core/api/client/browser";
import { campusHref } from "@/core/navigation";
import { movementFor } from "@/core/realtime";
import { toast } from "@/shared/ui/toast";

import { enterRoom } from "../services/room-entry-api.adapter";

function warn(title: string) {
  toast.add({ title, type: "warning" });
}

// Takes the member into a room without leaving the campus session: the call
// stays up and nothing reloads. The same walk as the Campus overview's, after
// campus-api has been told they are entering.
export function useEnterRoom() {
  const pathname = usePathname();
  const router = useRouter();
  const busy = useRef(false);
  const [entering, setEntering] = useState(false);

  async function enter(code: string) {
    if (busy.current) return;
    busy.current = true;
    setEntering(true);

    const entry = await enterRoom(browserApi, code);
    busy.current = false;
    setEntering(false);

    if (entry.kind !== "entered") {
      warn(
        entry.kind === "unusable"
          ? "That room link no longer works."
          : "We couldn't open that room. Try again.",
      );
      return;
    }
    if (!movementFor(entry.cohortId).sendGoToSpace(entry.spaceKey)) {
      warn("You're reconnecting. Try again in a moment.");
      return;
    }

    const map = campusHref(entry.cohortId);
    if (pathname !== map) router.push(map as Route);
  }

  return { enter, entering };
}
