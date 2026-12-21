// One sentence for a 403 everywhere in administration: the role was taken
// away during the session.
export function forbiddenCopy(action: string): string {
  return `You no longer have permission to ${action}.`;
}
