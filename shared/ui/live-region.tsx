import { cn } from "cn";
import type { ComponentProps } from "react";

/**
 * A polite live region that stays in the accessibility tree. Empty, it is
 * taken out of the layout (absolute) instead of hidden: display:none removes
 * it from the tree, and screen readers can then miss its first announcement.
 * Out of the flow it also adds no gap to a flex parent.
 */
function LiveRegion({ className, ...props }: ComponentProps<"div">) {
  return (
    <div
      role="status"
      data-slot="live-region"
      className={cn("empty:absolute", className)}
      {...props}
    />
  );
}

export { LiveRegion };
