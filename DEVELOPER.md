# Developer guide

How the Bloodsidian website is built, changed and shipped.

> **New here?** The [README](README.md) says what the site is, how to run it and how it is hosted. This guide goes deeper: how the pieces fit, how to regenerate the assets that are committed, and what to check before finishing.

## How the pieces fit

The site is a static [Astro](https://astro.build) build with three surfaces. Nothing runs on a server after the build.

| Surface | URL | What makes it |
|:--|:--|:--|
| **Homepage** | `/` | Astro components in `src/components/`, composed by `src/pages/index.astro`. The film's JavaScript lives in `src/film/`; its heavy drawing is [Blood](https://blood-lang.org) compiled to `public/film.wasm`. |
| **Demo** | `/demo/` | The real Bloodsidian app from [`../bloodsidian/web/`](../bloodsidian/web), compiled to `public/demo/app.wasm` and its blood scripts. `src/demo/` is the page around it: keyboard and pointer input, drawing, and browser storage. |
| **Documentation** | `/docs/` | Astro Starlight, from Markdown in `src/content/docs/docs/`. |

A few things follow from that shape:

- **The site builds without Blood.** `public/film.wasm`, `public/demo/`, `src/demo/blood/` and the screenshots in `src/assets/` are generated, and they are committed on purpose. You only need the Blood toolchain, the sibling `bloodsidian` checkout or ImageMagick to rebuild those parts.
- **The homepage degrades cleanly.** Its words are real text in the page, and each scene has a still picture. Without motion, JavaScript or WebAssembly it is a readable page with the same words. The film follows scrolling in both directions and never takes scrolling over.
- **The demo is the app, not a copy of it.** Fix or change behaviour in `../bloodsidian/web/` and rebuild; never edit the generated files in `src/demo/blood/`. What a visitor writes is kept in their own browser (`src/demo/keep.ts`), never sent or logged, and phones open it for reading only.
- **The numbers are measured.** Speed figures come from `tools/speed.sh` and size and memory figures from `tools/size.sh`. They live in `src/film/speed.ts` and `src/film/weight.ts`, and the scenes read them from there.

## Repository map

```text
bloodsidian-web/
├── src/
│   ├── pages/               /, /demo/, /demo/notes.json, and pages of their own
│   ├── components/          homepage scenes, header, footer, opening
│   ├── layouts/             shared page shell
│   ├── film/                film runtime, scroll scenes, scene clock, measured numbers
│   ├── demo/                demo page logic; blood/ is generated from the app
│   ├── content/docs/docs/   documentation pages (Starlight)
│   ├── styles/              tokens.css and page styles
│   ├── source.ts            address of the app's source code
│   └── assets/              generated app pictures used by the film
├── film/                    Blood source for public/film.wasm
├── demo/                    demo builder, font subsetting, example notes
├── notes/                   made-up sample vault for homepage pictures
├── public/                  film.wasm and demo/ (generated, committed), favicon
├── tools/                   checks, screenshot tools, measurement scripts
├── astro.config.mjs         Astro, Starlight and the docs sidebar
├── wrangler.jsonc           Cloudflare static assets deploy config
└── package.json             scripts and dependencies
```

## Requirements

| Requirement | Needed for | Notes |
|:--|:--|:--|
| Node.js 22.23.4 or newer, npm | Everything | The version is pinned in `package.json` (`engines`). |
| Playwright browsers | `npm run check`, screenshot tools | Install once with `npx playwright install chromium firefox`. |
| Sibling [`bloodsidian`](https://github.com/sakib3201/bloodsidian) checkout, built | Rebuilding the demo or app screenshots; measurements | Expected at `../bloodsidian`. `demo/build.sh` accepts `BLOODSIDIAN=/path/to/bloodsidian`. The scripts expect its built `bin/bloodsidian`. |
| Blood toolchain (`blood`, `clang`, `wasm-ld`) | Rebuilding `public/film.wasm` or the demo's `app.wasm` | `film/build.sh` looks in `~/.local/blood-llvm/bin` (override with `BLOOD_LLVM`). `demo/build.sh` calls the app's `web/build.sh`, which needs `blood` on `PATH` and the same LLVM tools (`BLOOD_WASM_CC`, `BLOOD_WASM_LD`). |
| ImageMagick 7 (`magick`) | `tools/app-shots.sh` | |
| Linux, Flathub Obsidian, `flatpak`, `kwin_wayland` | `tools/size.sh` | Runs both apps on a hidden Wayland screen. |

## Getting started

```sh
npm install
npx playwright install chromium firefox   # once
npm run dev                               # http://localhost:4321
```

| Command | What it does |
|:--|:--|
| `npm run dev` | Start Astro's development server. Pages are at `/`, `/demo/` and `/docs/`. |
| `npm run build` | Run `astro check` for types, then `astro build` into `dist/`. |
| `npm run preview` | Serve the built site locally. |
| `npm run check` | Type-check, build, check every page off screen at four widths, then use the demo as a visitor would in Chromium and Firefox. Screenshots go to `.shots/`. |

## Common workflows

### Change the homepage or the film

- The page is put together in `src/pages/index.astro`; the pieces are in `src/components/`. Shared behaviour for the scroll scenes is in `src/film/stage.ts` (the clock and the step into the app picture) and `ink.ts` (liquid and stone). The header crack and its blood are drawn by `src/film/vein.ts`.
- Colours and sizes come from `src/styles/tokens.css`, which repeats the app's values from `lib/theme` in the app repository. Change the app first, then copy the values here.
- When the name's font, `WEIGHT` or `LINE` change, change them in `src/components/Opening.astro` and `src/film/opening.ts` together.
- Each scroll scene plays by itself for two seconds when it comes into view and then rests. Its words must stay real text in the page, and its still picture must stand on its own without motion or WebAssembly.
- To look at one moment in a browser: `/?at=2.4` holds the opening film at 2.4 seconds; `/?scene=0.4` holds the scroll scenes at 0.4.
- To photograph moments, build and serve the site on port 4321 (`npm run build && npm run preview`), then run:

  ```sh
  node tools/film-shots.mjs                              # opening film -> .shots/film-*.png
  node tools/scene-shots.mjs 0,0.4,1 code,veins          # scroll scenes -> .shots/NAME-{wide,phone}-*.png
  ```

  Set `PORT` if the site is served elsewhere.

### Rebuild the demo

The demo is the app from the sibling repository, compiled for the browser.

1. Make the change in `../bloodsidian` (the browser side is `web/`). Test it there first.
2. From this repository's root, run `./demo/build.sh` (or `BLOODSIDIAN=/path/to/bloodsidian ./demo/build.sh`). It runs the app's `web/build.sh`, copies `app.wasm` into `public/demo/`, copies Blood's JavaScript and `BLOOD-LICENSE.txt` into `src/demo/blood/`, and makes small fonts with `demo/fonts.mjs` into `public/demo/fonts/`.
3. Run `node tools/demo.mjs` (or `npm run check`) and look at `.shots/demo-*`.

Rules for the demo:

- **Never edit `src/demo/blood/`** and do not hand-edit `public/demo/`. They are generated from the app.
- The page around the app is `src/pages/demo/index.astro`; `src/demo/app.ts` opens the app and carries input, buttons and browser errands; `src/demo/paint.ts` draws its frames; `src/demo/keep.ts` stores a visitor's changes in `localStorage` under `bloodsidian-demo` and nothing is sent anywhere.
- The example notes are only in `demo/notes/`. `src/pages/demo/notes.json.ts` serves them to the app. `/demo/?note=NAME` opens a note and `/demo/?show=graph` opens the graph; the homepage pictures link to these.
- `tools/demo.mjs` clicks at fixed places in the tour's links note and in `Deploy`. If you change those notes, change the test together.
- Phones (a coarse pointer and a short side below 600) open the demo for reading: `openApp(..., reads)`. A tap clicks, up and down scrolls, sideways drags, two fingers zoom the graph, and the keyboard comes only for searching. The check verifies this.

### Regenerate app screenshots

The pictures in `src/assets/` are photographs of the real app reading the made-up notes in `notes/`. They are used as the still versions behind the homepage film.

```sh
tools/app-shots.sh
```

Needs a built `../bloodsidian/bin/bloodsidian` and `magick`. The script copies `notes/` into a temporary vault, takes the pictures off screen and writes `app-wide`, `app-high`, the `-red` variants and the cropped `note-*`, `code-*` and `graph-*` images into `src/assets/`.

When notes in `notes/` change:

1. Run `tools/app-shots.sh`.
2. Check the positions and sizes the film expects in `src/film/diagram.ts`, `src/film/code.ts` and `src/film/graph.ts`, and update them if the note content moved.
3. Look at the new pictures with the screenshot tools above and `npm run check`.

### Update measured numbers

Numbers on the homepage are never invented. Both scripts use 1,001 generated notes (about 7 MB) made by `tools/many-notes.sh`.

- **Size and memory:** `tools/size.sh [seconds to rest] [rounds]` measures Bloodsidian and Obsidian side by side on a hidden `kwin_wayland` screen. Defaults are 40 seconds and 3 rounds; the documented longer run is `tools/size.sh 60 3` (about 7 minutes). Put the results into `MEMORY` and `DISK` in `src/film/weight.ts`, with the date. It needs the built app and Obsidian from Flathub.
- **Speed:** `tools/speed.sh` runs the app's own benchmark three times and prints middle and slowest times. Put the middle times into `MEASURED` in `src/film/speed.ts` and the slowest into the explanation in `src/components/Speed.astro`, with the date. Say what was measured and on which computer.

### Films in the documentation

`node tools/docs-films.mjs [NAME...]` records them from the built demo into `public/films/`: `NAME.gif`, which plays once, and `NAME.webp`, its last picture. Each one is a few lines in that
script: the note it starts in, and what a visitor does. It needs `ffmpeg` and takes about a minute for all of them. `tools/docs-shots.sh` draws what the demo cannot show (git, older versions,
spelling) with the app itself. In a page, a film is a link with the class `film` to the GIF, around its last picture; `src/components/Films.astro` lets it play when it is seen.

### Add a documentation page

Add a Markdown file under `src/content/docs/docs/` with `title` and `description` frontmatter, then add it to `sidebar` in `astro.config.mjs`. Starlight renders `/docs/`.

Draw every example of a block with the app (`just shot` in `../bloodsidian`) before it goes in. The install line stands in `src/source.ts` for the homepage, and in `docs/install.md`; the app's README has the same one.

## Checks and debugging

`npm run check` runs, in order:

1. `astro check` — TypeScript and Astro types.
2. `astro build` — writes the site to `dist/`.
3. `node tools/check.mjs` — serves `dist/` and opens every page in Chromium at 320, 390, 820 and 1440 pixels wide. It fails on page errors, console errors, broken internal links and pages that scroll sideways or cut off their header. Screenshots go to `.shots/<page>_<width>.png`.
4. `node tools/demo.mjs` — uses the demo as a visitor in Chromium and Firefox at 1280 × 800: starts the app, follows links, reads notes, ticks boxes, opens the graph, types, resets, checks the homepage pictures open the right notes, checks the demo opens in under five seconds on a throttled 20 Mbit/s connection, and uses the demo as a phone does: sidebar, scrolling, a slider, searching, and nothing written. Screenshots go to `.shots/demo-*`.

Run parts on their own after a build:

```sh
node tools/demo.mjs firefox      # Chromium and Firefox are the default
node tools/demo.mjs chromium
```

Debug links: `/?at=2.4` (opening film at 2.4 s), `/?scene=0.4` (scroll scenes at 0.4), `/demo/?note=Job%20queue` (open a note), `/demo/?show=graph` (open the graph). `.shots/` is ignored by git; look at the pictures there after any visible change.

## Deployment

The site is deployed on **Cloudflare Pages** at **[bloodsidian.pages.dev](https://bloodsidian.pages.dev)** (project `bloodsidian`).

| Setting | Value |
|:--|:--|
| Production branch | `main` |
| Build command | `npm run build` |
| Output directory | `dist` |
| Node version | `22.23.4` (`NODE_VERSION`) |

Pushes to `main` deploy to production; other branches get preview deployments. Work comes together in `develop` and reaches `main` as a release. `npm install` turns on the git hooks in `.githooks/`, which guard both branches; [AGENTS.md](AGENTS.md) has the rules.

All links in the site are root-relative (`/demo/`, `/docs/`, `/film.wasm`), so it must be served at the root of its domain — `https://bloodsidian.pages.dev` or a custom domain. `site` in `astro.config.mjs` is set to `https://bloodsidian.pages.dev` so the sitemap and link previews use the right URL. `dist/`, `.astro/` and `.wrangler/` are ignored by git.

`wrangler.jsonc` declares `assets.directory: "./dist"` (and serves `404.html` for missing pages) for optional static-assets Worker deploys with `npx wrangler deploy`; Cloudflare Pages does not run it. **Keep `wrangler.jsonc`:** without a Wrangler config, `wrangler deploy` runs Astro auto-configuration, adding `@astrojs/cloudflare` and Worker runtime types that break `astro check` on this site's browser code (`document.head.append`, `WebAssembly.instantiate`, and `src/film/vein.ts`'s SVG calls).

## Script reference

| Script | Needs | What it does |
|:--|:--|:--|
| `film/build.sh` | Blood toolchain | Lints, tests and builds `film/film/` into `public/film.wasm`, then runs `film/floor.mjs`. |
| `film/floor.mjs` | `public/film.wasm` | Works out the cracked floor of the opening once and keeps it as `src/film/floor.webp`, exact to the byte. |
| `demo/build.sh` | Sibling `bloodsidian` checkout with `web/build.sh` | Rebuilds `public/demo/app.wasm`, `src/demo/blood/` and `public/demo/fonts/`. |
| `tools/app-shots.sh` | Built `../bloodsidian/bin/bloodsidian`, `magick` | Photographs the real app with `notes/` into `src/assets/*.webp`. |
| `tools/check.mjs` | Built `dist/`, Playwright Chromium | Checks every page at four widths and saves pictures. |
| `tools/demo.mjs [browsers]` | Built `dist/`, Playwright browsers | Tests the demo and homepage links as a visitor would. Defaults to `chromium,firefox`. |
| `tools/film-speed.mjs [chip\|soft\|both]` | Built site, Playwright Chromium | Measures how much processor time the homepage takes, with a graphics chip and without one. `FOLDER=...` measures another build, to compare. |
| `tools/film-shots.mjs [moments]` | Built site on `PORT`, Playwright Chromium | Photographs moments of the opening film. |
| `tools/scene-shots.mjs [moments] [scenes]` | Built site on `PORT`, Playwright Chromium | Photographs moments of the scroll scenes. |
| `tools/gifs.mjs [home] [app]` | Built `dist/`, Playwright Chromium, `ffmpeg`; a graphics chip | Records the moving pictures of the READMEs: `docs/home.gif` here and `docs/images/demo.gif` in `../bloodsidian`. |
| `tools/docs-films.mjs [name...]` | Built `dist/`, Playwright Chromium, `ffmpeg` | Records the films of the documentation into `public/films/`. |
| `tools/docs-shots.sh` | The built app in `../bloodsidian`, `hunspell`, ImageMagick | Draws into `public/films/` what the demo cannot show: pictures of git, older versions, spelling, settings, events, flashcards, canvases and drawings for the documentation, and as `home-*` those of the homepage's quiet sections. |
| `tools/poster.mjs` | Built site, a graphics chip | Takes the finished name from the film as a picture, for computers without a chip: `src/assets/name-*.webp`. |
| `tools/size.sh [rest] [rounds]` | Built app, Flathub Obsidian, `flatpak`, `kwin_wayland` | Measures memory and disk against Obsidian for `src/film/weight.ts`. |
| `tools/speed.sh` | Sibling `bloodsidian` checkout and its benchmark | Measures the times for `src/film/speed.ts` and `src/components/Speed.astro`. |
| `tools/many-notes.sh DIR` | Sibling `bloodsidian` checkout | Makes the 1,001 notes (about 7 MB) used by the measurements. |

## House rules

- **Only true statements** about the app. Check claims in the [app's README](https://github.com/sakib3201/bloodsidian).
- **Never copy text or pictures from a real vault.** Use made-up notes such as those in `notes/` and `demo/notes/`.
- **Do not hand-edit generated files:** `public/film.wasm`, `public/demo/`, `src/demo/blood/`, `src/assets/*.webp`. Rebuild them with their scripts; they are committed so the site builds without Blood or the app checkout.
- **Change the app in the app repository**, then rebuild the demo. `src/demo/blood/` is never edited here.
- **Keep the degradation path working:** real words in the page, still pictures behind the film, the final demo link working without the film, and no demo download before a visitor opens or aims at it.
- **Run `npm run check` before finishing**, then look at the pictures in `.shots/`.
