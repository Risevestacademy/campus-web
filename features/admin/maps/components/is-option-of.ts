// `in` would accept inherited names such as "toString" or "__proto__".
export function isOptionOf<K extends string>(
  options: Readonly<Record<K, unknown>>,
  value: string,
): value is K {
  return Object.hasOwn(options, value);
}
