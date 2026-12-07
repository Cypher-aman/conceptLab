#!/usr/bin/env bash
set -euo pipefail
slug="${1:?Usage: bash bin/release.sh LESSON-ID /path/to/playback-review.json}"
review="${2:?Provide a playback review for this candidate}"
[[ "$slug" =~ ^[a-z][a-z0-9-]*$ ]] || { printf 'Invalid lesson ID\n' >&2; exit 1; }
review="$(cd "$(dirname "$review")" && pwd)/$(basename "$review")"
cd "$(dirname "$0")/.."
work="$PWD/.work/$slug"
[[ -f "$work/candidate.mp4" ]] || { printf 'No verified candidate for %s\n' "$slug" >&2; exit 1; }
mkdir "$work/build.lock" 2>/dev/null || { printf 'Another operation owns %s\n' "$work" >&2; exit 1; }
trap 'rm -f "$work/release.tmp.mp4" "$work/release-review.tmp.json"; rmdir "$work/build.lock"' EXIT
cp "$work/candidate.mp4" "$work/release.tmp.mp4"
cp "$review" "$work/release-review.tmp.json"
node bin/editorial-gate.mjs release "$work/release.tmp.mp4" "$work/release-review.tmp.json"
mkdir -p out
mv "$work/release.tmp.mp4" "out/$slug.mp4"
mv "$work/release-review.tmp.json" "$work/playback-review.json"
printf 'Ready: %s\n' "$PWD/out/$slug.mp4"
