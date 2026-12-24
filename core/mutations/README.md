# Mutations

One way to send a change that answers an outcome (`{ kind, problem? }`), for
every feature that writes from the browser: administration, the profile
editor, the feedback popup and the invite flag.

## Interface

```ts
import { useOutcomeMutation } from "@/core/mutations";

const { mutate, isPending, outcome, reset } = useOutcomeMutation({
  mutationFn: (changes: ProfilePatch) => saveOwnProfile(browserApi, changes),
  onOutcome: (saved) => {
    if (saved.kind === "saved") onSaved();
  },
});
```

It owns three rules, so no caller repeats them:

- a second press while a request is in flight sends nothing (the guard is set
  on the press, before the disabled state renders);
- nothing is retried: a retry after a lost response can repeat the change or
  answer 409 for the first one;
- a `"signed-out"` problem replaces the document with sign-in, and
  `onOutcome` is not called for it.

The caller keeps what differs: success effects (toast, cache write,
`router.refresh()`) and the copy for each problem.

The invite decision (`features/invitation/hooks/use-invite-decision.ts`) does
not use it: its guard stays set after an answer the backend took, so the
buttons never re-arm while the next page loads.
