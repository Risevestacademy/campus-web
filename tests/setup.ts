import "@testing-library/jest-dom/vitest";

import { cleanup, configure } from "@testing-library/react";
import { afterEach } from "vitest";

// The 1 s default runs out on a loaded machine before a render or an MSW reply
// lands. A wait still returns as soon as its element shows.
configure({ asyncUtilTimeout: 5_000 });

afterEach(cleanup);
