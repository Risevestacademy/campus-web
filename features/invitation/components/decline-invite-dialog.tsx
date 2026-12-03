"use client";

import { useState } from "react";

import { Button } from "@/shared/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/shared/ui/dialog";

import type { InviteDecision } from "../types/invite.types";

export function DeclineInviteDialog({
  answering,
  onDecline,
}: {
  answering: InviteDecision | undefined;
  onDecline: () => void;
}) {
  const [open, setOpen] = useState(false);
  const declining = answering === "decline";

  function changeOpen(next: boolean) {
    if (!next && declining) return;
    setOpen(next);
  }

  return (
    <Dialog open={open} onOpenChange={changeOpen}>
      <DialogTrigger
        disabled={answering !== undefined}
        render={<Button variant="link" className="justify-self-start px-0" />}
      >
        Decline invitation
      </DialogTrigger>
      <DialogContent showCloseButton={false}>
        <DialogHeader>
          <DialogTitle>Decline this invitation?</DialogTitle>
          <DialogDescription>
            Your invitation closes. If you change your mind, ask your Campus
            admin to send you a new one.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <DialogClose
            disabled={declining}
            render={<Button type="button" variant="outline" />}
          >
            Cancel
          </DialogClose>
          <Button
            variant="destructive"
            disabled={declining}
            onClick={onDecline}
          >
            {declining ? "Declining…" : "Decline invitation"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
