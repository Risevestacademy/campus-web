import type { MetadataRoute } from "next";

import { BRAND_COLORS } from "./brand-colors";
import { SITE_NAME } from "./site";

// "browser", not "standalone": Campus is not offered as an installable app.
export function buildManifest(): MetadataRoute.Manifest {
  return {
    name: SITE_NAME,
    short_name: "Campus",
    icons: [
      {
        src: "/android-chrome-192x192.png",
        sizes: "192x192",
        type: "image/png",
      },
      {
        src: "/android-chrome-512x512.png",
        sizes: "512x512",
        type: "image/png",
      },
    ],
    theme_color: BRAND_COLORS.cobalt,
    background_color: "#ffffff",
    display: "browser",
  };
}
