import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";

import { getServerApi } from "@/core/api/client/server";
import { campusPreJoinHref, campusWalkHref } from "@/core/navigation";
import { requireRouteAccess, SessionUnavailable } from "@/features/auth";
import {
  enterRoomLink,
  parseRoomLinkCode,
  RoomLinkNotice,
} from "@/features/room-link";

export const metadata: Metadata = { title: "Joining a room" };

interface RoomLinkPageProps {
  params: Promise<{ code: string }>;
}

export default async function RoomLinkPage({ params }: RoomLinkPageProps) {
  const code = parseRoomLinkCode((await params).code);
  if (!code) notFound();

  const access = await requireRouteAccess({ kind: "room-link" });
  if (access.kind === "unavailable") {
    return <SessionUnavailable retryHref={access.retryHref} />;
  }

  const entry = await enterRoomLink(await getServerApi(), code);
  if (entry.kind === "entered") {
    redirect(
      campusPreJoinHref(
        entry.cohortId,
        campusWalkHref(entry.cohortId, entry.spaceKey),
      ),
    );
  }

  return <RoomLinkNotice kind={entry.kind} retryHref={`/join/${code}`} />;
}
