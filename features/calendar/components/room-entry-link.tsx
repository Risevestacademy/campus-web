"use client";

import { cn } from "cn";
import Link from "next/link";
import type { ComponentProps } from "react";

import { useEnterRoom } from "../hooks/use-enter-room";
import { roomHref } from "../services/room-href";

// A way into a room from inside campus. A plain press walks there from where
// the member is; opened in a new tab it is the join page, like any room link.
export function RoomEntryLink({
  code,
  className,
  ...props
}: Omit<ComponentProps<typeof Link>, "href" | "onNavigate" | "prefetch"> &
  Readonly<{ code: string }>) {
  const { enter, entering } = useEnterRoom();

  return (
    <Link
      {...props}
      href={roomHref(code)}
      // Opening the join page enters the room, so it is never fetched ahead.
      prefetch={false}
      aria-disabled={entering || undefined}
      className={cn(className, entering && "opacity-50")}
      onNavigate={(event) => {
        event.preventDefault();
        void enter(code);
      }}
    />
  );
}
