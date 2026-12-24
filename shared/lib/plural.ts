const ENGLISH = new Intl.PluralRules("en");

// "1 invite", "3 invites", "2 classes". The words are English, so the rule is.
export function plural(count: number, one: string, other = `${one}s`): string {
  return `${count} ${ENGLISH.select(count) === "one" ? one : other}`;
}
