---
name: release
description: Bring develop to main and push it. Only when Sakib asks for a release.
disable-model-invocation: true
---

# Release

Sakib must have asked for this release. The question "may I?" names what goes out.

1. `git switch develop`, `git status` is clean, `git fetch`, and `develop` is not behind `origin/develop` or `origin/main`.
2. Run the skill `verify`. `public/demo/app.wasm` must come from a state of the app that is on its `main`.
3. Show Sakib `git log --oneline --no-merges main..develop` in plain words, unless they already know what is in it.
4. `git switch main && git merge --no-ff develop -m "release: WHAT IS NEW"`.
5. `ALLOW_MAIN=1 git push origin main`, then `git push origin develop`. Never force. If it is refused, fetch and look why.
6. Cloudflare needs about a minute. Then check that `https://bloodsidian.pages.dev/`, `/demo/` and `/docs/` answer, and that the live
   `demo/app.wasm` has the same `sha256sum` as `public/demo/app.wasm`.
7. `git switch develop`.
