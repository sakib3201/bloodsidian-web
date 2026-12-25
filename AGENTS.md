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
- **Scroll scenes** share one look: what moves is liquid, what is finished is obsidian with light in its cracks, and most end in
  a still picture of the real app. Each plays by itself for two seconds when it comes into view, then rests. `src/film/stage.ts`
  has the clock and the last step into the app, `ink.ts` draws liquid and stone, `src/components/Scene.astro` is the frame
  with the still version. `/?scene=0.4` holds one moment; `node tools/scene-shots.mjs 0,0.4,1 code,veins` photographs them (set `PORT`).
- **The demo** is the app from `../bloodsidian/web/`, not a copy of its ideas: mend the app there, then run `demo/build.sh`.
  Never edit `src/demo/blood/`. A visitor's text stays in their browser (`src/demo/keep.ts`) and is never sent or logged.
  After a change to it run `node tools/demo.mjs`, and look at `.shots/demo-*`.
- **The last button** is a normal link with an SVG stone (`src/film/shards.ts`, worked out while the site is built), and only CSS
  moves it: no canvas, no WebAssembly. It must be complete and readable from the first moment, also without scripts.
- **When notes in `notes/` change,** run `tools/app-shots.sh` and measure the places in `src/film/{diagram,code,graph}.ts` again.
- **Numbers about size and memory** come only from `tools/size.sh` (about 7 minutes: `tools/size.sh 60 3`) and stand in `src/film/weight.ts`.
  It runs Obsidian with an empty profile on a hidden screen. Both stones are drawn in the measured proportion.
- **Links into the demo:** `/demo/?note=NAME` opens a note, `/demo/?show=graph` the graph. The pictures on the homepage use them.
  `tools/demo.mjs` clicks at fixed places in the tour's links note and in `Deploy`: change both together.
- **Demo notes** are only in `demo/notes/`: `Start here` shows most features, `Feature tour/` one each, `Sample project/` daily use.
  `notes/` is for the pictures of the homepage. Look at every note you change with `/demo/?note=NAME`.
- **Header:** `src/film/vein.ts` draws the crack and the blood in it, for the homepage and the demo.
- **Numbers about speed** come only from `tools/speed.sh`. Say what was measured and on which computer.
- **Colours and fonts** come from `src/styles/tokens.css`, which repeats the app's values.
- **Only true statements** about the app: check them in `../bloodsidian/README.md`.
- **Never copy text or pictures from the real vault.** Use made-up notes, such as those in `../bloodsidian/testdata/vault/`.
- **Before finishing:** `npm run check`, then look at the pictures in `.shots/`.
- **Never credit an agent** in a commit or pull request: no co-author lines, no "generated with" text, no session links.
