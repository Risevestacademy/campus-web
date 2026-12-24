import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, within } from "storybook/test";

import yourCohort from "@/assets/landing-page/your-cohort.svg";
import yourCohortDark from "@/assets/landing-page/your-cohort-dark.svg";

import { ThemedImage } from "./themed-image";

const meta = {
  title: "Home/ThemedImage",
  component: ThemedImage,
  args: {
    light: yourCohort,
    dark: yourCohortDark,
    alt: "Your cohort",
    width: 205,
    height: 141,
  },
} satisfies Meta<typeof ThemedImage>;

export default meta;

type Story = StoryObj<typeof meta>;

// Both are in the page and CSS shows one, so exactly one is accessible.
export const Default: Story = {
  play: async ({ canvasElement }) => {
    await expect(
      within(canvasElement).getAllByRole("img", { name: "Your cohort" }),
    ).toHaveLength(1);
  },
};

// Auto margins centre a block, not an inline image, so the dark image has to
// lay out as a block like the light one.
export const Dark: Story = {
  args: { className: "mx-auto" },
  decorators: [
    (Story) => (
      <div data-theme="dark" data-testid="frame">
        <Story />
      </div>
    ),
  ],
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const frame = canvas.getByTestId("frame").getBoundingClientRect();
    const image = canvas
      .getByRole("img", { name: "Your cohort" })
      .getBoundingClientRect();

    await expect(image.left - frame.left).toBeCloseTo(
      frame.right - image.right,
      0,
    );
    await expect(image.left).toBeGreaterThan(frame.left);
  },
};
