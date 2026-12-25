#!/usr/bin/env bash
# Builds the demo: the app itself for the browser, Blood's scripts for its page, and smaller fonts. The results are in git, so
# the site itself builds without Blood. Set BLOODSIDIAN to the app's folder when it is not ../bloodsidian.
set -euo pipefail
cd "$(dirname "$0")/.."
app=$(cd "${BLOODSIDIAN:-../bloodsidian}" && pwd)
made=$(mktemp -d); trap 'rm -rf "$made"' EXIT
"$app/web/build.sh" "$made"
mkdir -p public/demo/fonts src/demo/blood
cp "$made/app.wasm" public/demo/
cp "$made/"*.js "$made/BLOOD-LICENSE.txt" src/demo/blood/
node demo/fonts.mjs "$app/assets/fonts" public/demo/fonts
