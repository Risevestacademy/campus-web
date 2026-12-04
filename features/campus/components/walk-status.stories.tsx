import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { WalkStatusView } from "./walk-status";

const meta = {
  title: "Features/Campus/WalkStatus",
  component: WalkStatusView,
  decorators: [
    (Story) => (
      <div className="bg-cobalt-500/10 flex justify-center p-6">
        <Story />
      </div>
    ),
  ],
  args: { onStop: () => true },
} satisfies Meta<typeof WalkStatusView>;

export default meta;

type Story = StoryObj<typeof meta>;

export const OnTheMap: Story = {
  args: { hint: "Or press an arrow key" },
};

export const InTheDock: Story = {};
