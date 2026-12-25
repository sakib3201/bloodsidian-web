# bloodsidian-web

The website of [Bloodsidian](../bloodsidian): a homepage with a film drawn by Blood, a demo that runs in the browser, and
the documentation. So far the film has only its opening: a drop falls
and the name rises out of the liquid. The letters and the liquid can be touched. The demo is not built yet.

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
| `film/` | the film's motion, in Blood. `film/build.sh` tests it and writes `public/film.wasm`, which is in git |
| `src/film/` | draws that motion: `liquid.frag.glsl` is the light, `opening.ts` plays it, `letters.ts` fills the letters |
| `src/styles/tokens.css` | the app's colours and sizes; everything else uses these |
| `tools/check.mjs` | the check |
| `tools/film-shots.mjs` | pictures of moments of the film, on two screens; `/?at=2.4` shows one in a browser |

A new page in the documentation also needs a line in `sidebar` in `astro.config.mjs`.
