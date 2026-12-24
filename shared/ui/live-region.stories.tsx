import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, within } from "storybook/test";

import { LiveRegion } from "./live-region";

const meta = {
  title: "Primitives/LiveRegion",
  component: LiveRegion,
} satisfies Meta<typeof LiveRegion>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Empty: Story = {
  render: () => (
    <div className="flex flex-col gap-4">
      <div data-testid="above" className="bg-muted h-8 w-40" />
      <LiveRegion />
      <div data-testid="below" className="bg-muted h-8 w-40" />
    </div>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    // getByRole skips elements hidden from assistive tech, display:none included.
    const region = canvas.getByRole("status");
    await expect(getComputedStyle(region).display).not.toBe("none");

    // Empty, it adds no gap: the boxes sit one gap (16px) apart.
    const above = canvas.getByTestId("above").getBoundingClientRect();
    const below = canvas.getByTestId("below").getBoundingClientRect();
    await expect(below.top - above.bottom).toBe(16);
  },
};

export const Announcing: Story = {
  render: () => (
    <div className="flex flex-col gap-4">
      <LiveRegion className="text-sm">Reconnecting to campus…</LiveRegion>
    </div>
  ),
  play: async ({ canvasElement }) => {
    const region = within(canvasElement).getByRole("status");
    await expect(region).toHaveTextContent("Reconnecting to campus…");
    await expect(getComputedStyle(region).position).toBe("static");
  },
};
