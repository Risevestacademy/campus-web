import type { ReactNode } from "react";

type StatusRowProps = Readonly<{
  icon?: ReactNode;
  title: string;
  hint?: string;
  children: ReactNode;
}>;

export function StatusRow({ icon, title, hint, children }: StatusRowProps) {
  return (
    <div className="bg-background flex items-center gap-2 rounded-2xl py-2 pr-2 pl-2.5 text-sm">
      {icon}
      <p className="grid">
        <span className="font-medium">{title}</span>
        {hint && (
          <span className="text-foreground-secondary -mt-px text-xs">
            {hint}
          </span>
        )}
      </p>
      {children}
    </div>
  );
}
