import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import campusMap from "@/assets/landing-page/editable-spatial-illustration.svg";
import campusMapDark from "@/assets/landing-page/editable-spatial-illustration-dark.svg";

import { CatalogueCardLink } from "./catalogue-card-link";

const meta = {
  title: "Composites/CatalogueCardLink",
  component: CatalogueCardLink,
  args: {
    href: "/campus",
    title: "Cohort 1",
    description: "C1",
    image: campusMap,
    imageDark: campusMapDark,
  },
} satisfies Meta<typeof CatalogueCardLink>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const WithoutDescription: Story = {
  args: {
    title: "Open cohort",
    description: undefined,
  },
};
