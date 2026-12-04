# SEO

## Interface

`index.ts` exports what the `app/` metadata files wire up:

- `readSiteOrigin()`: the public origin from `NEXT_PUBLIC_SITE_URL`, or
  `undefined` when the deployment is not the public site.
- `buildRootMetadata(origin)`: the root layout's metadata, with a title
  template, icons, Open Graph, the Twitter card, and `noindex` for every page.
- `buildHomeMetadata(origin)`: the landing page's canonical, and its opt-in to
  indexing on the public site.
- `buildRobots(origin)`, `buildSitemap(origin)`: `/robots.txt` and
  `/sitemap.xml`.
- `buildManifest()`: the web app manifest served by `app/manifest.ts`.
- `JsonLd`: a structured-data script that content cannot break out of.

## Indexing rule

Every page is `noindex` unless it opts in, so a new route is never indexed by
omission. Only `/` opts in, and only when `NEXT_PUBLIC_SITE_URL` is set, which
the production service alone does. Then the sitemap lists it and share URLs
are absolute. Without it, `robots.txt` disallows everything. Private routes
stay crawlable on production so crawlers can read their `noindex`.

## Modules

| Module            | Owns                                                        |
| ----------------- | ----------------------------------------------------------- |
| `site.ts`         | site name, description, and origin parsing                  |
| `metadata.ts`     | root and landing-page metadata                              |
| `crawling.ts`     | `robots.txt` and sitemap entries                            |
| `json-ld.tsx`     | escaping structured data into a script tag                  |
| `manifest.ts`     | the web app manifest                                        |
| `brand-colors.ts` | brand colours for the share card and the manifest           |
| `share-card.tsx`  | the Open Graph image, rendered by `app/opengraph-image.tsx` |

The icons are the favicon.io pack in `public/`, declared by
`buildRootMetadata`; `buildManifest` lists the Android ones. They sit at the
root because browsers and crawlers request `/favicon.ico` there. `share-card.tsx` stays out of
`index.ts` so `node:fs` and `next/og` never reach a module that imports the
barrel; `app/opengraph-image.tsx` imports it by path.

## Contributing

- A new public page opts in to indexing the way `buildHomeMetadata` does and
  adds itself to `buildSitemap`. A private route needs nothing.
- Page-specific structured data belongs to the feature that owns the page,
  rendered through `JsonLd`.

## Tests

```bash
pnpm vitest run --project=unit core/seo
```
