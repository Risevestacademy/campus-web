export type RecordProblem =
  "invalid" | "signed-out" | "forbidden" | "missing" | "unavailable";

const RECORD_PROBLEMS: Readonly<Partial<Record<number, RecordProblem>>> = {
  400: "invalid",
  401: "signed-out",
  403: "forbidden",
  404: "missing",
};

// What a status means on a route that reads or changes one record. A route
// whose 409 has its own meaning passes it in `own`.
export function recordProblem<TOwn extends string = never>(
  status: number,
  own: Readonly<Partial<Record<number, TOwn>>> = {},
): RecordProblem | TOwn {
  return own[status] ?? RECORD_PROBLEMS[status] ?? "unavailable";
}
