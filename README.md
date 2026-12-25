# bloodsidian-web

The website of [Bloodsidian](../bloodsidian): a homepage with a film drawn by Blood, a demo that runs in the browser, and
the documentation. The film and the demo are not built yet.

Needs Node 22.23 or newer.

```sh
npm install
npx playwright install chromium   # once, for the check
npm run dev      # http://localhost:4321
npm run check    # types, build, then every page off screen at three widths; pictures go to .shots/
```

| Path | What it is |
|---|---|
| `src/pages/` | the homepage and other pages of their own |
| `src/content/docs/docs/` | the documentation, in Markdown, shown at `/docs/` |
| `src/styles/tokens.css` | the app's colours and sizes; everything else uses these |
| `tools/check.mjs` | the check |

A new page in the documentation also needs a line in `sidebar` in `astro.config.mjs`.
