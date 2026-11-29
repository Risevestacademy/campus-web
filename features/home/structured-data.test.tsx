import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { HomeStructuredData } from "./structured-data";

describe("HomeStructuredData", () => {
  it("renders nothing without a site URL, so no relative schema URLs ship", () => {
    const { container } = render(<HomeStructuredData origin={undefined} />);

    expect(container).toBeEmptyDOMElement();
  });
});
