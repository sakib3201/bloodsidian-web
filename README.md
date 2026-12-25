<p align="center">
  <img src="public/favicon.svg" width="64" height="64" alt="Bloodsidian icon" />
</p>

<h1 align="center">Bloodsidian Web</h1>

<p align="center">
  <strong>The website of <a href="https://github.com/sakib3201/bloodsidian">Bloodsidian</a> — a fast, native note app for developers, written in <a href="https://blood-lang.org">Blood</a>.</strong><br />
  A homepage film, a live demo of the app in your browser, and the documentation.
</p>

<p align="center">
  <a href="https://astro.build"><img src="https://img.shields.io/badge/Astro-7-ff5d01?style=flat-square&logo=astro&logoColor=white" alt="Astro 7" /></a>
  <a href="https://blood-lang.org"><img src="https://img.shields.io/badge/Blood-WebAssembly-c8102e?style=flat-square" alt="Blood WebAssembly" /></a>
  <a href="https://workers.cloudflare.com"><img src="https://img.shields.io/badge/Hosted%20on-Cloudflare-f38020?style=flat-square&logo=cloudflare&logoColor=white" alt="Hosted on Cloudflare" /></a>
  <img src="https://img.shields.io/badge/Node-22.23.4%2B-5fa04e?style=flat-square&logo=nodedotjs&logoColor=white" alt="Node 22.23.4 or newer" />
</p>

<p align="center">
  <img src="src/assets/app-wide-red.webp" alt="Bloodsidian reading the made-up Job queue note: the note tree, a diagram, and a code change with comments." width="100%" />
</p>

<p align="center"><sub>The real app reading a made-up note from <code>notes/</code>. Screenshots are taken off screen by <code>tools/app-shots.sh</code>.</sub></p>

---

> **Blood is liquid; sidian is obsidian.** A drop of red blood falls onto black stone, runs through its cracks and climbs up as the name. When the tagline is said, it all turns blue. Scroll, and the film keeps moving: text melts into a diagram, a code change cracks open to show its reason, notes link into a graph, and the app is measured in speed and weight against Obsidian. At the end, the liquid becomes the button that opens the demo.

## What's inside

| Part | What it is |
|:--|:--|
| **Homepage film** | An opening drop of blood and five scroll scenes — diagrams, code, links, speed, size — drawn by Blood compiled to WebAssembly. The words are real text in the page, the film follows scrolling in both directions and never takes it over, and still pictures take its place without motion or WebAssembly. |
| **Live demo** (`/demo/`) | The real app built for the browser, not a mock-up. It opens with made-up notes from `demo/notes/`; what you write stays in your browser's storage, **Reset** deletes it, and nothing is sent anywhere. Small screens get a message instead. |
| **Documentation** (`/docs/`) | Built with Astro Starlight from Markdown in `src/content/docs/docs/`. |
| **Measured claims** | Speed, memory and disk figures come from `tools/speed.sh` and `tools/size.sh` and live in `src/film/speed.ts` and `src/film/weight.ts`. No imagined numbers. |

## Quick start

Needs Node 22.23.4 or newer.

```sh
git clone https://github.com/sakib3201/bloodsidian-web.git
cd bloodsidian-web
npm install
npx playwright install chromium firefox   # once, for the checks
npm run dev                               # http://localhost:4321
```

| Command | What it does |
|:--|:--|
| `npm run dev` | Start Astro's development server at `http://localhost:4321` |
| `npm run build` | Type-check (`astro check`) and build the static site into `dist/` |
| `npm run preview` | Serve the built site locally |
| `npm run check` | Type-check, build, check every page off screen at three widths, and use the demo as a visitor would in Chromium and Firefox. Pictures go to `.shots/`. |

## Hosting

The site is hosted on **Cloudflare** as a static Workers project (`bloodsidian-web`). `wrangler.jsonc` tells Wrangler to upload `dist/` as static assets; no adapter or server code is needed.

| Setting | Value |
|:--|:--|
| Production branch | `main` |
| Build command | `npm run build` |
| Output directory | `dist` |
| Deploy command | `npx wrangler deploy` |
| Node version | `22.23.4` (`NODE_VERSION`) |

Keep `wrangler.jsonc` in the repository: without a Wrangler config, `wrangler deploy` tries to auto-configure the Astro Cloudflare adapter, which this static site does not use. Pushes to `main` deploy to production; other branches get preview deployments. All links are root-relative, so the site must be served at the root of its domain (`bloodsidian-web.<your-subdomain>.workers.dev`, `bloodsidian-web.pages.dev`, or a custom domain). Set `site` in `astro.config.mjs` to the final address for the sitemap and link previews.

For a classic **Cloudflare Pages** project instead, use build command `npm run build` and output directory `dist`, and leave the deploy command empty — Pages serves `dist/` itself and does not run Wrangler.

## Developers

The full guide — architecture, regenerating the film and demo, screenshots, measurements, checks and deployment — is in **[DEVELOPER.md](DEVELOPER.md)**.

The site builds with Node alone: the compiled WebAssembly in `public/` and the generated scripts in `src/demo/blood/` are committed, so working on pages, styles or docs does not need Blood. The sibling [`bloodsidian`](https://github.com/sakib3201/bloodsidian) checkout, Blood and ImageMagick are needed only to rebuild those generated parts.

| Path | What it is |
|:--|:--|
| `src/pages/` | The homepage, the demo's page and its notes endpoint, and other pages of their own |
| `src/components/`, `src/layouts/` | The homepage's scroll scenes, header, footer and shared page layout |
| `src/content/docs/docs/` | The documentation in Markdown, shown at `/docs/`. A new page also needs a line in `sidebar` in `astro.config.mjs` |
| `film/` | The film's motion in Blood: `film.blood` has the drop and the splash, `word.blood` the name, `stone.blood` the cracks of the floor. `film/build.sh` tests it and writes `public/film.wasm`, which is in git |
| `src/film/` | Draws that motion: `liquid.frag.glsl` is the light, `opening.ts` plays it, `letters.ts` fills the tagline, and `text.ts`, `code.ts`, `veins.ts`, `speed.ts`, `weight.ts` and `ending.ts` are the scroll scenes |
| `notes/` | Made-up notes for the pictures of the homepage. `tools/app-shots.sh` photographs the real app with them |
| `demo/` | `demo/build.sh` builds the app from `../bloodsidian` (or `BLOODSIDIAN`) and makes small fonts; the results in `public/demo/` and `src/demo/blood/` are in git. `demo/notes/` holds the demo's own notes for the browser |
| `src/demo/` | The page around the app: `app.ts` for input and errands, `paint.ts` for drawing, `keep.ts` for storage. `src/demo/blood/` are Blood's own scripts, never edited here |
| `src/styles/tokens.css` | The app's colours and sizes, repeated from the app. Everything else uses them |
| `tools/` | `check.mjs` and `demo.mjs` for checks, `serve.mjs` for the built site, `app-shots.sh` for app pictures, `film-shots.mjs` and `scene-shots.mjs` for the film, `size.sh` and `speed.sh` for measurements |

House rules in short:

- **Only true statements** about the app; check them in the [app's README](https://github.com/sakib3201/bloodsidian).
- **Made-up notes only.** Never copy text or pictures from a real vault.
- **Never edit `src/demo/blood/`**; change the app in `bloodsidian`, then run `demo/build.sh`.
- **Run `npm run check` before finishing**, then look at the pictures in `.shots/`.

---

<p align="center"><sub>Written in <a href="https://blood-lang.org">Blood</a>. Not connected with Obsidian, whose name belongs to its makers.</sub></p>
