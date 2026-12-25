#!/usr/bin/env bash
# Measures Bloodsidian and Obsidian (from Flathub) the same way, for src/film/weight.ts: how much of the disk each needs, and how
# much memory with the same 1,001 notes, one of them open, in a window of 1280 x 800. Both run on a screen that nobody sees,
# Obsidian with an empty profile, without plugins and without network, so your own settings and notes are not touched.
#   tools/size.sh [SECONDS TO REST=40] [ROUNDS=3]
# Memory is PSS: everything a program and its helpers hold, with parts shared by several programs counted by their share.
set -euo pipefail
rest=${1:-40} rounds=${2:-3}
here=$(cd "$(dirname "$0")" && pwd)
app=$(cd "$here/../../bloodsidian" && pwd)
tmp=$(mktemp -d "${TMPDIR:-/tmp}/size.XXXXXX")
screen=bloodsidian-size-$$
pids=()
cleanup() { for p in "${pids[@]}"; do kill "$p" 2>/dev/null || true; done; sleep 1; rm -rf "$tmp" 2>/dev/null || true; }
trap cleanup EXIT
"$here/many-notes.sh" "$tmp/made"
note="Projects/Note 8.md"

# A program and everything it started.
family() { local p; echo "$1"; for p in $(pgrep -P "$1" || true); do family "$p"; done; }
memory() {
	local all=0 own=0 n=0 p
	for p in $(family "$1"); do
		[ -r "/proc/$p/smaps_rollup" ] || continue
		case "$(cat "/proc/$p/comm" 2>/dev/null)" in bwrap | xdg-dbus-proxy | bash | sh | flatpak | dbus-*) continue ;; esac
		read -r a b < <(awk '/^Pss:/ {a = $2} /^Private_(Clean|Dirty):/ {b += $2} END {print a + 0, b + 0}' "/proc/$p/smaps_rollup" 2>/dev/null) || continue
		all=$((all + a)) own=$((own + b)) n=$((n + 1))
	done
	echo "$((all * 1024 / 1000000)) MB in $n processes, $((own * 1024 / 1000000)) MB of it alone"
}

kwin_wayland --virtual --width 1280 --height 800 --no-lockscreen --no-global-shortcuts --no-kactivities --socket "$screen" >"$tmp/kwin.log" 2>&1 &
pids+=($!)
for _ in $(seq 50); do [ -S "$XDG_RUNTIME_DIR/$screen" ] && break; sleep 0.2; done
export WAYLAND_DISPLAY=$screen; unset DISPLAY

for round in $(seq "$rounds"); do
	mkdir -p "$tmp/$round"/{config,state,profile}
	cp -r "$tmp/made/notes" "$tmp/$round/a"; cp -r "$tmp/made/notes" "$tmp/$round/b"
	XDG_CONFIG_HOME="$tmp/$round/config" XDG_STATE_HOME="$tmp/$round/state" "$app/bin/bloodsidian" "$tmp/$round/a" --note "$note" --size 1280x800 >"$tmp/$round/a.log" 2>&1 &
	one=$!; pids+=("$one")
	sleep "$rest"
	kill -0 "$one" 2>/dev/null || { echo "Bloodsidian stopped:"; cat "$tmp/$round/a.log"; exit 1; }
	echo "Bloodsidian: $(memory "$one")"
	kill "$one"; wait "$one" 2>/dev/null || true

	mkdir -p "$tmp/$round/b/.obsidian"
	echo "{\"vaults\":{\"0123456789abcdef\":{\"path\":\"$tmp/$round/b\",\"ts\":1,\"open\":true}},\"updateDisabled\":true}" >"$tmp/$round/profile/obsidian.json"
	leaf="{\"id\":\"2222222222222222\",\"type\":\"leaf\",\"state\":{\"type\":\"markdown\",\"state\":{\"file\":\"$note\",\"mode\":\"preview\",\"source\":false}}}"
	echo "{\"main\":{\"id\":\"1111111111111111\",\"type\":\"split\",\"children\":[{\"id\":\"3333333333333333\",\"type\":\"tabs\",\"children\":[$leaf]}],\"direction\":\"vertical\"},\"active\":\"2222222222222222\"}" >"$tmp/$round/b/.obsidian/workspace.json"
	flatpak run --unshare=network --filesystem="$tmp" --env=OBSIDIAN_CLEAN_CACHE=0 md.obsidian.Obsidian --user-data-dir="$tmp/$round/profile" --window-size=1280,800 ${SIZE_PORT:+--remote-debugging-port=$SIZE_PORT} >"$tmp/$round/b.log" 2>&1 &
	two=$!; pids+=("$two")
	sleep "$rest"
	kill -0 "$two" 2>/dev/null || { echo "Obsidian stopped:"; tail -20 "$tmp/$round/b.log"; exit 1; }
	echo "Obsidian: $(memory "$two")"
	[ -z "${KEEP:-}" ] || { ls "$tmp/$round/b/.obsidian"; for p in $(family "$two"); do echo "$p $(cat /proc/$p/comm) $(awk '/^Pss:/ {print $2}' /proc/$p/smaps_rollup 2>/dev/null)"; done; tail -5 "$tmp/$round/b.log"; }
	for p in $(family "$two"); do kill "$p" 2>/dev/null || true; done
	wait "$two" 2>/dev/null || true
done

lib="$app/.toolchain/lib/libwgpu_native.so"
echo "Bloodsidian on disk: $(($(cat "$app/bin/bloodsidian" "$app/bin/bloodsidian-mcp" "$lib" "$app"/assets/fonts/* | wc -c) / 1000000)) MB, packed $(tar -C / -czf - "${app#/}/bin/bloodsidian" "${app#/}/bin/bloodsidian-mcp" "${lib#/}" "${app#/}/assets/fonts" 2>/dev/null | wc -c) bytes"
# Without what Flathub adds: pandoc, git, GitHub's program and their libraries.
at=$(flatpak info --show-location md.obsidian.Obsidian)/files
echo "Obsidian $(flatpak info md.obsidian.Obsidian | awk '/Version/ {print $2}') on disk: $(du -scb --exclude="$at"/{bin,lib,libexec,share,texlive} "$at"/* | tail -1 | awk '{print int($1 / 1000000)}') MB"
