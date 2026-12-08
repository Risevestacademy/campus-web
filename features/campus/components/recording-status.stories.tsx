import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { RecordingStatusView } from "./recording-status";

const meta = {
  title: "Features/Campus/RecordingStatus",
  component: RecordingStatusView,
  decorators: [
    (Story) => (
      <div className="bg-cobalt-500/10 flex justify-center p-6">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof RecordingStatusView>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Recording: Story = {};
