---
name: verify
description: Check a change to the Bloodsidian website before calling it done. Which checks to run and which pictures to look at.
---

# Check a change

1. Always: `npm run check`. It takes about two minutes. Alone, after a build: `node tools/check.mjs`, `node tools/demo.mjs [chromium|firefox]`.
2. Look at the pictures in `.shots/`: `<page>_<width>.png`, `demo-*`, and `demo-phone-*`.
3. Scroll scenes or the opening: `node tools/scene-shots.mjs 0,0.4,1 NAME`, `node tools/film-shots.mjs` with the built site on `PORT`.
4. Speed matters on the homepage: after changing the film, check that it still runs smoothly, also in a phone's size.
5. Words: every claim about the app is in `../bloodsidian/README.md`, and nothing was rounded or invented.
6. Say what ran and what came out. Safari and real phones are not covered: say so when it matters.
