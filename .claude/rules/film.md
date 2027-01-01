---
paths:
  - "src/film/**"
  - "film/**"
  - "src/components/**"
  - "src/styles/**"
  - "src/pages/index.astro"
---

# The homepage, its film and the header

- **The film** follows the scroll position in both directions and never takes over scrolling. Its words are also real text in
  the page. Without motion or WebAssembly, still pictures take its place.
- **The name** is a normal heading; the canvas draws over it. When the font, `WEIGHT` or `LINE` change, change them in
  `src/components/Opening.astro` and `src/film/opening.ts` together.
- **Speed:** the picture is drawn in parts (`PARTS` in `src/film/liquid.ts`), each with a small program and only where it
  can be. The app behind the name is a still picture; `tools/app-shots.sh` bakes its fade. Measure after every change: `tools/film-speed.mjs`.
- **Scroll scenes** share one look: what moves is liquid, what is finished is obsidian with light in its cracks, and most end in
  a still picture of the real app. Each plays by itself for two seconds when it comes into view, then rests. `src/film/stage.ts`
  has the clock and the last step into the app, `ink.ts` draws liquid and stone, `src/components/Scene.astro` is the frame
  with the still version. `/?scene=0.4` holds one moment; `node tools/scene-shots.mjs 0,0.4,1 code,veins` photographs them (set `PORT`).
- **Quiet sections** (`Safe`, `Agents`, `BuiltIn`, `Bring` in `src/components/`) have no film and nothing that moves. Their pictures, `public/films/home-*`, come from `tools/docs-shots.sh`.
- **The last button** is a normal link with an SVG stone (`src/film/shards.ts`, worked out while the site is built), and only CSS
  moves it: no canvas, no WebAssembly. It must be complete and readable from the first moment, also without scripts.
- **Header:** `src/film/vein.ts` draws the crack and the blood in it, for the homepage and the demo.
- **Colours and fonts** come from `src/styles/tokens.css`, which repeats the app's values.
- Phones: look at 390x844, and at 750x342 for a phone on its side. Below 30rem of height scenes do not play. What can be tapped is at least 44 pixels high.
- To look at one moment, and to photograph scenes: `DEVELOPER.md`, "Change the homepage or the film".
- **Motion rests:** nothing moves by itself without end. The light in the cracks stands still after two seconds (`RESTS` in `src/film/opening.ts`), the glow of the last
  button breathes twice, and the first screen has a button that stops or repeats the film. The sentence that says what the app is can be read from the first moment.
- **Without a graphics chip** a browser draws WebGL with the processor, and the film kept all of it busy. `src/components/Opening.astro` looks for that and sets
  `data-slow`. Then the name is a ready picture (`src/assets/name-*.webp`, from `tools/poster.mjs`), no code of the film is loaded, and the header and the last button
  do not animate. Nothing may ask for WebGL there: one picture drawn by the processor took 5 seconds of it. `giveUp` in `opening.ts` sets `data-slow` later, when the first pictures take too long.
- **After a change to the last picture of the film** run `tools/poster.mjs` again. The film's code comes by `import()` only when it plays (`src/film/prepare.ts` is the small part that is always there).
- **Every picture is work for the browser**, whatever is on it. Calm parts of the film show half as many (`calmly`), and screens with 120 or more pictures a second get every second one (`SHORTEST`).
