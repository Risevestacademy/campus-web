import { readFile } from "node:fs/promises";
import { join } from "node:path";

import { ImageResponse } from "next/og";

import { BRAND_COLORS } from "./brand-colors";
import { SITE_NAME } from "./site";

export const SHARE_CARD_ALT = `${SITE_NAME}: your people, your place, your campus.`;
export const SHARE_CARD_SIZE = { width: 1200, height: 630 };

// Next resolves file-convention assets from the project root, not this file.
async function readLogoMark(): Promise<string> {
  const svg = await readFile(
    join(process.cwd(), "assets/icon-inverse.svg"),
    "base64",
  );

  return `data:image/svg+xml;base64,${svg}`;
}

export async function renderShareCard(): Promise<ImageResponse> {
  return new ImageResponse(
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        width: "100%",
        height: "100%",
        padding: 80,
        background: BRAND_COLORS.cobalt,
        color: BRAND_COLORS.paper,
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 24 }}>
        {/* Satori renders this, not a browser, so next/image cannot apply. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={await readLogoMark()} alt="" width={60} height={92} />
        <span style={{ fontSize: 40, fontWeight: 600 }}>{SITE_NAME}</span>
      </div>
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          fontSize: 96,
          fontWeight: 800,
          lineHeight: 1,
          letterSpacing: -3,
          textTransform: "uppercase",
        }}
      >
        <span>Your people.</span>
        <span>Your place.</span>
        <span style={{ color: BRAND_COLORS.lemon }}>Your campus.</span>
      </div>
    </div>,
    SHARE_CARD_SIZE,
  );
}
