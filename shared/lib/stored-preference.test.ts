import { afterEach, describe, expect, it, vi } from "vitest";

import { createStoredPreference } from "./stored-preference";

afterEach(() => {
  vi.restoreAllMocks();
});

describe("createStoredPreference", () => {
  it("keeps the open document in step when storage is unavailable", () => {
    for (const method of ["getItem", "setItem", "removeItem"] as const) {
      vi.spyOn(Storage.prototype, method).mockImplementation(() => {
        throw new DOMException("Storage is disabled", "SecurityError");
      });
    }
    const preference = createStoredPreference({
      key: "campus-test",
      changeEvent: "campus-test-change",
      parse: (stored) => stored ?? "fallback",
    });
    const onChange = vi.fn();
    const unsubscribe = preference.subscribe(onChange, () => {});

    expect(preference.read()).toBe("fallback");
    expect(() => preference.write("chosen")).not.toThrow();
    expect(() => preference.write(undefined)).not.toThrow();
    expect(onChange).toHaveBeenCalledTimes(2);

    unsubscribe();
  });
});
