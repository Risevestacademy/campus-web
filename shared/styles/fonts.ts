import "./font-subsets.css";

import localFont from "next/font/local";

// Latin is preloaded. The other subsets Google serves for each family are in
// font-subsets.css, which also builds the two variables the theme reads.
// Files, sources and checksums: assets/fonts/sources.json.

const bricolageGrotesque = localFont({
  src: "../../assets/fonts/bricolage-grotesque/latin.woff2",
  variable: "--font-bricolage-grotesque-latin",
  weight: "200 800",
  display: "swap",
});

const instrumentSans = localFont({
  src: "../../assets/fonts/instrument-sans/latin.woff2",
  variable: "--font-instrument-sans-latin",
  weight: "400 700",
  display: "swap",
});

export const fontVariableClasses = `${bricolageGrotesque.variable} ${instrumentSans.variable}`;
