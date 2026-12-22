import { z } from "zod";

export const FIRST_PAGE = 1;

export const pageNumberSchema = z
  .string()
  .regex(/^[1-9]\d*$/)
  .transform(Number)
  .pipe(z.int());

const pageNumberOrFirst = pageNumberSchema.catch(FIRST_PAGE);

// What Next hands a page: a key given twice arrives as an array.
export type SearchParams = Readonly<
  Record<string, string | string[] | undefined>
>;

export function firstSearchParameter(
  value: string | string[] | undefined,
): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

// Each key's first value, for a schema or a reader that takes one string.
export function firstSearchParameters(
  params: SearchParams,
): Record<string, string | undefined> {
  return Object.fromEntries(
    Object.entries(params).map(([key, value]) => [
      key,
      firstSearchParameter(value),
    ]),
  );
}

export function parsePageNumber(value: string | string[] | undefined): number {
  return pageNumberOrFirst.parse(firstSearchParameter(value));
}
