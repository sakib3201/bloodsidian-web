# bloodsidian-web

The website of [Bloodsidian](../bloodsidian): a homepage with a film drawn by Blood, a demo that runs in the browser, and
the documentation. So far the film has only its opening: a drop of
red blood falls on black stone, runs through its cracks and climbs up as the name. "Blood" is liquid and melts under a
finger; "sidian" is obsidian and breaks. All of it turns blue when the tagline is said. After it come four scroll
scenes of two seconds each: text becomes a diagram, a code change shows its reason, notes connect to a graph, and the measured
speed (`src/film/{text,code,veins,speed}.ts`). At the end the liquid becomes the button that opens the demo.

The demo at `/demo/` is the app itself, built for the browser, with example notes. What a visitor writes is kept in the
storage of their own browser, and "Start again" removes it. Nothing is sent anywhere. Small screens get a message instead.

Needs Node 22.23 or newer.

```sh
npm install
npx playwright install chromium firefox   # once, for the check
npm run dev      # http://localhost:4321
npm run check    # types, build, then every page off screen at three widths, and the demo in two browsers; pictures go to .shots/
```

| Path | What it is |
|---|---|
| `src/pages/` | the homepage and other pages of their own |
| `src/content/docs/docs/` | the documentation, in Markdown, shown at `/docs/` |
| `film/` | the film's motion, in Blood: `film.blood` has the drop and the splash, `word.blood` the name, `stone.blood` the cracks of the floor. `film/build.sh` tests it and writes `public/film.wasm`, which is in git |
| `src/film/` | draws that motion: `liquid.frag.glsl` is the light, `opening.ts` plays it, `letters.ts` fills the tagline |
| `notes/` | made-up notes. `tools/app-shots.sh` photographs the real app with them, for the window behind the name |
| `demo/` | `demo/build.sh` builds the app from `../bloodsidian` (or `BLOODSIDIAN`) and makes small fonts; the results in `public/demo/` and `src/demo/blood/` are in git. `demo/notes/` has the demo's own notes beside those in `notes/` |
| `src/demo/` | the page around the app: `app.ts` input and errands, `paint.ts` drawing, `keep.ts` storage. `src/demo/blood/` are Blood's own scripts, never edited here |
| `src/styles/tokens.css` | the app's colours and sizes; everything else uses these |
| `tools/check.mjs`, `tools/demo.mjs` | the check of all pages, and one that uses the demo as a visitor would |
| `tools/film-shots.mjs` | pictures of moments of the film, on two screens; `/?at=2.4` shows one in a browser |

A new page in the documentation also needs a line in `sidebar` in `astro.config.mjs`.
