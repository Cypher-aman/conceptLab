#!/usr/bin/env bash
set -euo pipefail
input="${1:?Usage: bash bin/build.sh examples/lesson.json}"
input="$(cd "$(dirname "$input")" && pwd)/$(basename "$input")"
cd "$(dirname "$0")/.."
command -v ffmpeg >/dev/null
command -v ffprobe >/dev/null
summary="$(node bin/validate.mjs "$input")"
printf '%s\n' "$summary"
slug="$(node -e 'console.log(JSON.parse(process.argv[1]).id)' "$summary")"
review="${input%.json}.review.json"
[[ -f "$review" ]] || { printf 'Missing editorial script review: %s\n' "$review" >&2; exit 1; }
work="$PWD/.work/$slug"
mkdir -p "$work" out
mkdir "$work/build.lock" 2>/dev/null || { printf 'A build already owns %s\n' "$work" >&2; exit 1; }
trap 'rmdir "$work/build.lock"' EXIT
cp "$input" "$work/input.json"
cp "$review" "$work/script-review.json"
staged_summary="$(node bin/validate.mjs "$work/input.json")"
staged_slug="$(node -e 'console.log(JSON.parse(process.argv[1]).id)' "$staged_summary")"
[[ "$staged_slug" == "$slug" ]] || { printf 'Lesson ID changed during preparation.\n' >&2; exit 1; }
node bin/editorial-gate.mjs preflight "$work/input.json" "$work/script-review.json"
node voice/speak.mjs "$work/input.json" "$work"
python3 bin/media.py assemble "$work/input.json" "$work"
python3 bin/mix.py "$work"
browser=()
if [[ -n "${REMOTION_BROWSER_EXECUTABLE:-}" ]]; then
  browser+=("--browser-executable=$REMOTION_BROWSER_EXECUTABLE")
fi
"$PWD/node_modules/.bin/remotion" render src/index.jsx LectureRelease "$work/picture.mp4" "${browser[@]}" --props="$work/render.json" --codec=h264 --muted --image-format=jpeg --jpeg-quality=86 --crf=20 --overwrite --concurrency="${CONCEPTLAB_RENDER_CONCURRENCY:-4}"
ffmpeg -v error -y -i "$work/picture.mp4" -i "$work/mix.wav" -f ffmetadata -i "$work/release-chapters.ffmeta" \
  -map 0:v:0 -map 1:a:0 -map_metadata 2 -map_chapters 2 -c:v copy -c:a aac -b:a 192k \
  -movflags +faststart "$work/candidate.tmp.mp4"
python3 bin/media.py verify "$work/candidate.tmp.mp4" "$work" --bookends
ffmpeg -v error -i "$work/candidate.tmp.mp4" -map 0:v:0 -map 0:a:0 -f null -
mv "$work/candidate.tmp.mp4" "$work/candidate.mp4"
printf 'Candidate ready for full playback review: %s\n' "$work/candidate.mp4"
printf 'Then run: bash bin/release.sh %s /absolute/path/to/playback-review.json\n' "$slug"
