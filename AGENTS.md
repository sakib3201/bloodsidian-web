# bloodsidian-web: notes for agents

The website of the app in `../bloodsidian`: homepage, demo and documentation. Astro, Starlight for `/docs/`, plain CSS and TypeScript;
Blood compiled to WebAssembly draws the film and the demo. No React, Tailwind or animation library unless Sakib agrees.

## Always

- **Pushing `main` publishes the site** within a minute. Never publish without Sakib.
- **Only true statements** about the app: check them in `../bloodsidian/README.md`. Numbers come only from `tools/speed.sh` and `tools/size.sh`.
- **Never copy text or pictures from the real vault.** Use made-up notes.
- **Never edit what is generated:** `src/demo/blood/`, `public/demo/`, `public/film.wasm`, `src/assets/*.webp`. Run their scripts. The app is
  mended in `../bloodsidian`.
- **What visitors write stays in their browser.** Nothing is sent or logged.
- **Work in small steps** that Sakib has approved, and stop for review after each. Never weaken a check to make it pass.
- **Never credit an agent** in a commit or pull request: no co-author lines, no "generated with" text, no session links.

## Branches

- **`develop` is where work comes together.** Start each piece of work on a branch of its own from `develop` (`fix/…`, `feature/…`,
  `slice/…`), and merge it back into `develop` with `--no-ff` once its checks pass and Sakib has approved the work.
- **`main` is what is released.** Cloudflare publishes it. Every other branch that is pushed gets a public preview address as well. It changes only when Sakib asks for a release (skill `release`), or for an urgent fix they
  want there at once; that fix is then merged into `develop` too.
- Sakib may push to `main` at any time. Agents push only when Sakib asks. Never force a push. Delete a branch once it is merged.
- Where the playbook in the vault says "merge to `main`", read `develop`.

## Commands

`npm run dev`, `npm run build`, `npm run check` (types, build, all pages at three widths, the demo as a visitor and with a finger).
Before you say something is done: skill `verify` (`.claude/skills/verify/SKILL.md`).

## Read only what the work needs

The rules for each part are in `.claude/rules/`. Claude Code loads one by itself when you open a file it is for. **With any other tool,
read it before you change such a file.**

| You change | Read |
|---|---|
| `src/film/`, `film/`, `src/components/`, styles, the homepage | `film.md` |
| `src/demo/`, `demo/`, `src/pages/demo/`, `tools/demo.mjs` | `demo.md` |
| numbers on speed, size and memory, and their scripts | `measured-numbers.md` |
| `notes/`, `src/assets/` | `pictures-of-the-app.md` |
| `src/content/docs/` | `documentation.md` |

Only when the work calls for it: `DEVELOPER.md` for how the pieces fit, every script and the hosting;
`../sakibs_obsidian/topics/Bloodsidian/planning/milestones/Bloodsidian S11 website and demo.md` for the plan.

## Guardrails

These stop mistakes; they are not permission. If one stops you, find out why, and never go around it without Sakib.

- **Git hooks** in `.githooks/`, for every tool and person: no commit straight on `main`, no changes to generated files,
  no keys or tokens, no credit to agents, no forced push, and a quick check before a push. `npm install` turns them on.
  `ALLOW_MAIN=1` and `ALLOW_GENERATED=1` are for Sakib, or for you after they said yes to exactly that.
- **Claude Code** (`.claude/`): `settings.json` refuses edits to files that are copied or generated, `hooks/guard.sh` looks at commands.
- Stop and ask when the same check fails after three different fixes, when a dependency or tool must be installed or upgraded, or
  when a decision is missing.
