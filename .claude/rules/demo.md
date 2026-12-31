---
paths:
  - "src/demo/**"
  - "demo/**"
  - "src/pages/demo/**"
  - "public/demo/**"
  - "tools/demo.mjs"
---

# The demo

- **The demo** is the app from `../bloodsidian/web/`, not a copy of its ideas: mend the app there, then run `demo/build.sh`.
  Never edit `src/demo/blood/`. A visitor's text stays in their browser (`src/demo/keep.ts`) and is never sent or logged.
  After a change to it run `node tools/demo.mjs`, and look at `.shots/demo-*`.
- **Links into the demo:** `/demo/?note=NAME` opens a note, `/demo/?show=graph` the graph. The pictures on the homepage use them.
  `tools/demo.mjs` clicks at fixed places in the tour's links note and in `Deploy`: change both together.
- **Demo notes** are only in `demo/notes/`: `Start here` shows most features, `Feature tour/` one each, `Sample project/` daily use.
  `notes/` is for the pictures of the homepage. Look at every note you change with `/demo/?note=NAME`.
- On phones the demo is for reading: `openApp(..., reads)`. `tools/demo.mjs` uses it with a finger too.
- `app.wasm` must be built from a committed state of `../bloodsidian`. Say in the commit which one.
- **Keyboard and screen readers:** the app takes the keyboard only when somebody clicks, types or comes in with Tab. After Escape the next Tab leaves it again. The open note
  stands as normal HTML beside the picture (`src/demo/words.ts`), and the app's places that can be pressed as buttons. Keep all of it working: `tools/demo.mjs` tries it.
- **Other scripts:** the app has no fonts for them here. It asks the page how wide such a piece is (`Painter.sizes`, `take_sizes`), and the page writes it with the visitor's own font.
- **Days in the examples:** `{{today+3}}` in a demo note becomes a date when the demo opens.
