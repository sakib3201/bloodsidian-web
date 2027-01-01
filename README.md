<p align="center">
  <img src="public/favicon.svg" width="64" height="64" alt="Bloodsidian icon" />
</p>

<h1 align="center">Bloodsidian Web</h1>

<p align="center">
  <strong>The website of <a href="https://github.com/sakib3201/bloodsidian">Bloodsidian</a> — a fast, native note app for developers, written in <a href="https://blood-lang.org">Blood</a>.</strong><br />
  A homepage film, a live demo of the app in your browser, and the documentation.
</p>

<p align="center">
  <a href="https://bloodsidian.pages.dev">Website</a> ·
  <a href="https://bloodsidian.pages.dev/demo/">Live demo</a> ·
  <a href="https://bloodsidian.pages.dev/docs/">Documentation</a> ·
  <a href="https://bloodsidian.pages.dev/docs/install/">Install the app</a> ·
  <a href="https://github.com/sakib3201/bloodsidian">The app's source code</a>
</p>

<p align="center">
  <a href="https://astro.build"><img src="https://img.shields.io/badge/Astro-7-ff5d01?style=flat-square&logo=astro&logoColor=white" alt="Astro 7" /></a>
  <a href="https://blood-lang.org"><img src="https://img.shields.io/badge/Blood-WebAssembly-c8102e?style=flat-square" alt="Blood WebAssembly" /></a>
  <a href="https://bloodsidian.pages.dev"><img src="https://img.shields.io/badge/bloodsidian.pages.dev-f38020?style=flat-square&logo=cloudflare&logoColor=white" alt="bloodsidian.pages.dev" /></a>
  <img src="https://img.shields.io/badge/Node-22.23.4%2B-5fa04e?style=flat-square&logo=nodedotjs&logoColor=white" alt="Node 22.23.4 or newer" />
</p>

<p align="center">
  <a href="https://bloodsidian.pages.dev"><img src="docs/home.gif" alt="The homepage: red blood runs through black stone, forms the name Bloodsidian and turns blue. Then text becomes a diagram, a code change shows its reason, and stones compare the size of two apps." width="100%" /></a>
</p>

---

> **Blood is liquid; sidian is obsidian.** A drop of red blood falls onto black stone, runs through its cracks and climbs up as the name. When the tagline is said, it all turns blue. Scroll, and the film keeps moving: text melts into a diagram, a code change cracks open to show its reason, notes link into a graph, and the app is measured in speed and weight against Obsidian. At the end stands a stone with light in its cracks: the button that opens the demo.

## What's inside

| Part | What it is |
|:--|:--|
| **Homepage film** | An opening drop of blood and five scroll scenes — diagrams, code, links, speed, size — drawn by Blood compiled to WebAssembly. The words are real text in the page, the film follows scrolling in both directions and never takes it over, and still pictures take its place without motion or WebAssembly. |
| **Live demo** (`/demo/`) | The real app built for the browser, not a mock-up. It opens with made-up notes from `demo/notes/`; what you write stays in your browser's storage, **Reset** deletes it, and nothing is sent anywhere. On phones the notes are for reading. |
| **Documentation** (`/docs/`) | How to install and use the app: 15 pages, from first steps to script blocks and agents. Built with Astro Starlight from Markdown in `src/content/docs/docs/`. |
| **Measured claims** | Speed, memory and disk figures come from `tools/speed.sh` and `tools/size.sh` and live in `src/film/speed.ts` and `src/film/weight.ts`. |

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
| `npm run check` | Type-check, build, check every page off screen at four widths, and use the demo as a visitor would in Chromium and Firefox. Pictures go to `.shots/`. |

## Working on it

The site builds with Node alone. Everything made with Blood, such as the film, the demo and the app's pictures, is committed, so
pages, styles and documentation need nothing else.

- **[DEVELOPER.md](DEVELOPER.md)** is the full guide: repository map, rebuilding the film and the demo, screenshots, measurements,
  checks and deployment.
- **The app** has its own repository, [`bloodsidian`](https://github.com/sakib3201/bloodsidian). The demo is built from it, so mend the
  app there.
- **Pushing `main` publishes the site** to [bloodsidian.pages.dev](https://bloodsidian.pages.dev). Run `npm run check` first.

---

<p align="center"><sub>Written in <a href="https://blood-lang.org">Blood</a>. Not connected with Obsidian, whose name belongs to its makers.</sub></p>
