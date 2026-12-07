# StackUnfold Video Framework

A diagram-based storyboard kit for technical lessons on the dark Ink Blueprint backdrop. The same visual shell, voice, cue timing, chapter structure, and release checks apply to every lesson. A topic supplies its own example, narration, steps, and objects.

Start with [AGENTS.md](AGENTS.md) and the [approved OSI timeline](reference/osi/TIMELINE.md). The editable OSI lesson is in `examples/osi-one-photo.json`. `examples/binary-search-mini.json` demonstrates the same production rules with different content and generic scene types.

## Locked release profile

Ink Blueprint v1 uses the checked-in [background artwork](public/stackunfold/ink-blueprint.png), [shared canvas](src/BrandCanvas.jsx) and [bookends](src/bookends.jsx). All three parts of the video use the same artwork. The release build automatically inserts the opener, closer and their sounds. The [release profile](release-profile.json) pins the artwork bytes and shared timing. Put the topic in the lesson data and use `openingTitle` when a shorter display title is needed.

## Create a lesson

For Codex or another coding agent, paste this instruction from the project folder:

> Read AGENTS.md and use the StackUnfold Video Framework. Create a lesson about [topic] for [audience], using one concrete example. Write a standalone film script and lesson JSON in examples/. Pass editorial preflight, render a candidate, and review the entire export with sound before releasing it. Use the Ink Blueprint theme and standard narrator from the framework.

For manual authoring, copy `examples/binary-search-mini.json`, choose a new `id`, and edit the content. Run this before recording any audio:

```sh
node bin/validate.mjs examples/my-lesson.json
```

## Install once

Use Node.js 24, Python 3.10+, NumPy, FFmpeg and ffprobe, curl, and Bash. The commands work on macOS or Linux. Run them from this folder.

```sh
npm ci
npm ci --prefix voice --ignore-scripts
python3 -m venv .venv
source .venv/bin/activate
python3 -m pip install numpy
bash bin/setup-model.sh
```

The CPU-only voice uses Kokoro with the `af_heart` voice at speed `0.92`. Model weights download once from a pinned Hugging Face revision. Narration generation runs locally after setup. Set `CONCEPTLAB_KOKORO_MODEL` to use an existing local copy. Remotion normally provisions its supported browser. Set `REMOTION_BROWSER_EXECUTABLE` if you need to use one that is already installed.

## Build, review, and release

Create the adjacent `<lesson>.review.json` using [the editorial review requirements](EDITORIAL-REVIEW.md). The build runs the locked asset, schema, and editorial checks before synthesizing speech.

```sh
bash bin/build.sh examples/my-lesson.json
```

Read the exact candidate at `.work/<lesson-id>/candidate.mp4` at normal speed with sound from start to finish. Record the playback evidence and the candidate file hash, then release it.

```sh
bash bin/release.sh my-lesson /absolute/path/to/playback-review.json
```

The released H.264/AAC file in `out/` includes chapters, narration, and synchronized sound effects. Beat audio is cached by voice, speed, and text.

## Reuse the lecture opening and closing

The opener shows a signal entering a component and reveals the steps inside. The closing settles on the StackUnfold mark and the website line. Both use a fixed camera.

Render the opening with the current lesson title and reuse the closing across topics:

```sh
npx remotion render src/index.jsx LectureOpening out/opening.mp4 --props='{"title":"Binary Search"}'
npx remotion render src/index.jsx LectureClosing out/closing.mp4
```

Use `LectureOpening` for the 2.25-second title card and `LectureClosing` for the 2.75-second end card. For a second title, pass a different `title` prop to the same opening composition.

## What a lesson contains

| Field | Purpose |
| --- | --- |
| `question`, `takeaway`, `sources` | Define what the learner should understand and where the technical claims come from. |
| `steps` | Supply two to nine compact labels for the fixed step rail. |
| `chapters` | Use hook, map, explain, payoff and recap in order. An explanation can span several chapters. |
| `cues` | Supply one action, its result, the current step, a shot list, and the spoken beats. Use a `focus` marker when the active step changes. |
| `beats` | Give each spoken thought a visual progress value `at` and a conversational `narration` line. Use optional `spoken` only to guide the voice on pronunciation. |
| `shots` | Start the first shot and beat at `at: 0`. Later values are positions in the visual sequence. Each shot cut and step highlight must have a beat at the same position. Choose a scene. The camera stays fixed by default. Use optional `focusTarget: {x, y}` percentages for a shot that needs a close look at a particular object. Use outlined nodes, thin links, and orange moving dots for network diagrams. Keep a supported mood value for storyboard compatibility. The renderer uses the Ink Blueprint background across shots. |

### Pick what to show

- `hero` shows the subject or outcome. Give it a `subject` or place an `asset` in `public/`.
- `map` introduces the step sequence.
- `state` compares values or shows a state change. Set `cells`, `active` and `removed` indices, and an optional `target`.
- `path` carries a named `payload` along a route of labeled `nodes`. Each node has `x` and `y` coordinates inside the scene. Set `reverse: true` to reverse the trip.
- `stack` builds or opens nested layers. List `items` from the innermost outward. Set `reverse: true` to unwrap.
- `compare` and `recap` show two or three cards, each with a title and detail.
- `osi` renders the OSI reference lesson as animated system diagrams. For an original scene that the generic types do not cover, add a renderer in `src/index.jsx`, register its type in `src/standard.mjs`, and add its data checks in `bin/validate.mjs`. Keep camera movement in scene content and put motion-independent text in the fixed overlay.

## What is enforced

The validator checks the chapter order, complete step coverage, cue and shot references, scene variety, and visual input ranges. The renderer keeps a short title in the top-left, a small gray StackUnfold lockup in the top-right, and a compact step rail along the bottom. Orange marks the active step. The build checks the final file for a valid video track, chapters, no subtitle track, continuous timing, and recorded speech at every visual beat. The separate release command writes the finished filename after the playback review passes for the same candidate bytes.

Technical accuracy, the quality of the story, and whether the visuals really clarify a concept still need editorial review. Use AGENTS.md to make that review repeatable.

## Narration and visual timing

Write as if you were explaining the example to one person. Start with what happened, name the layer naturally as you explain its job, and connect that job to what happens next. Let the graphics carry the layer numbers and screen position. For example, “The home router is the first stop, so the phone puts the packet inside a frame for that link.”

Start a new beat when the viewer needs to notice a new actor, a change of state, or a different step. The voice is recorded beat by beat. The measured recording lengths set the video frames for those transitions. If a scene flips a state halfway through its animation, put a beat at that visual position and continue the explanation there. Match changes to the first phrase that describes them. Review the cuts and states against the spoken line before publishing.
