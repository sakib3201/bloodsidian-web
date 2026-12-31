#!/usr/bin/env bash
# Builds the film's motion into public/film.wasm. The result is in git, so the site itself builds without Blood.
set -euo pipefail
cd "$(dirname "$0")"
llvm="${BLOOD_LLVM:-$HOME/.local/blood-llvm/bin}"
export BLOOD_CC="$llvm/clang" BLOOD_WASM_LD="$llvm/wasm-ld"
blood lint film
blood test film
blood build film --emit cdylib --target wasm32-unknown-unknown --opt z -o ../public/film.wasm
echo "film.wasm: $(wc -c < ../public/film.wasm) bytes, $(gzip -9 -c ../public/film.wasm | wc -c) compressed"
node floor.mjs
