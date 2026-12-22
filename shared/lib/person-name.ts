export const UNNAMED_MEMBER = "Campus member";

export function nameOf(displayName: string | null | undefined): string {
  return displayName?.trim() || UNNAMED_MEMBER;
}

// The first word of a name, or nothing for a blank one, so a greeting can
// leave the name out instead of greeting "Campus".
export function firstNameOf(
  displayName: string | null | undefined,
): string | undefined {
  return displayName?.trim().split(/\s+/)[0] || undefined;
}
