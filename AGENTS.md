# bloodsidian-web: notes for agents

- **What it is:** the website of the app in `../bloodsidian`. Plan: `../sakibs_obsidian/topics/Bloodsidian/planning/milestones/Bloodsidian S11 website and demo.md`.
- **Work in small steps** that Sakib has approved, and stop for review after each. Never publish, push or create a remote without Sakib.
- **Stack:** Astro, Starlight for `/docs/`, plain CSS and TypeScript. Blood compiled to WebAssembly draws the film and the demo.
  No React, Tailwind or animation library unless Sakib agrees.
- **The film** follows the scroll position in both directions and never takes over scrolling. Its words are also real text in
  the page. Without motion or WebAssembly, still pictures take its place.
- **The name** is a normal heading; the canvas draws over it. When the font, `WEIGHT` or `LINE` change, change them in
  `src/components/Opening.astro` and `src/film/opening.ts` together.
- **Speed:** the picture is drawn in parts (`PARTS` in `src/film/liquid.ts`), each with a small program and only where it
  can be. The app behind the name is a still picture; `tools/app-shots.sh` bakes its fade. Measure after every change.
- **Scroll scenes** share one look: what moves is liquid, what is finished is obsidian with light in its cracks, and each ends
  in a still picture of the real app. The lamps are in `src/film/light.glsl`. How far the page is scrolled decides
  everything. `node tools/scene-shots.mjs 0,0.4,1` draws moments of one (set `PORT`).
- **Colours and fonts** come from `src/styles/tokens.css`, which repeats the app's values.
- **Only true statements** about the app: check them in `../bloodsidian/README.md`.
- **Never copy text or pictures from the real vault.** Use made-up notes, such as those in `../bloodsidian/testdata/vault/`.
- **Before finishing:** `npm run check`, then look at the pictures in `.shots/`.
- **Never credit an agent** in a commit or pull request: no co-author lines, no "generated with" text, no session links.
