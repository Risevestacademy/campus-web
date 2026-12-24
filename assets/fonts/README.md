# Fonts

The two application fonts, kept in the repository so a build needs no request
to Google Fonts. `shared/styles/fonts.ts` loads Latin with `next/font/local`;
`shared/styles/font-subsets.css` declares the other subsets.

| Family              | Weights | Subsets                      | Licence                       |
| ------------------- | ------- | ---------------------------- | ----------------------------- |
| Bricolage Grotesque | 200-800 | latin, latin-ext, vietnamese | `bricolage-grotesque/OFL.txt` |
| Instrument Sans     | 400-700 | latin, latin-ext             | `instrument-sans/OFL.txt`     |

These are the variable WOFF2 files Google Fonts serves for each family, with
the weight axis only. They are byte for byte the files `next/font/google`
downloaded before.

`sources.json` records each file's source URL, size and SHA-256, and each
family's upstream repository and commit. `tests/font-files.test.ts` fails when
a file and its record disagree, or when a font here has no record.

## Subsets

Latin is preloaded. The other subsets download only when a page has a
character from their range: latin-ext has the naira sign (U+20A6) and letters
such as ṣ and ń; vietnamese has ẹ, ọ, ị and ụ. `tests/e2e/fonts.spec.ts` checks
both halves in a browser.

`next/font/local` cannot give one file a `unicode-range`, so those subsets are
plain `@font-face` rules under their own family name, listed ahead of Latin in
`--font-bricolage-grotesque` and `--font-instrument-sans`. A browser skips a
family for a character outside its ranges, so Latin text never fetches them.
The ranges are Google's.

## Updating a font

1. Open the family's `stylesheet` URL from `sources.json` in a browser (Google
   answers with WOFF2 only for a browser user agent).
2. Download each subset's file over the one here.
3. Update `source`, `bytes` and `sha256` in `sources.json`, and the unicode
   range in `shared/styles/font-subsets.css` if Google changed it.
4. Copy the family's `OFL.txt` again from `github.com/google/fonts` (`ofl/`).
