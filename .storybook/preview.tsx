import "../app/globals.css";
import "./fonts.css";

import type { Preview } from "@storybook/nextjs-vite";

globalThis.document?.documentElement.classList.add("font-sans", "antialiased");

const preview: Preview = {
  parameters: {
    a11y: {
      test: "error",
    },
    controls: {
      matchers: {
        color: /(background|color)$/i,
        date: /Date$/i,
      },
    },
    layout: "padded",
    options: {
      storySort: {
        order: ["Foundations", "Primitives", "Features", "Campus"],
      },
    },
  },
  tags: ["autodocs"],
};

export default preview;
