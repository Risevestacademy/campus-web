import type { ReactNode } from "react";

export function Notice({ children }: { children: ReactNode }) {
  return (
    <p
      role="alert"
      className="border-border text-foreground-secondary dark:border-shell-line rounded-3xl border p-6"
    >
      {children}
    </p>
  );
}
