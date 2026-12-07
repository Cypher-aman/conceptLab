# Editorial review for StackUnfold videos

The build has two checks. Complete the script review before recording. Complete the playback review before publishing. The creator owns both reviews. The learner should not have to review a weak first draft.

## Check the script

Review the narration and panels from the beginning as a viewer who only knows what the script has established. A cold open may tease the problem. Before the detailed explanation starts, show the ordinary case in the same scenario. Explain what the person does, who handles it, where the data goes, what the important terms refer to, and what changes when the problem occurs. Compare the effect with the normal case.

For the cat-and-dog film, show opening the page, the browser making two image requests, both responses sharing a connection, and the browser assembling an image from delivered bytes. A beginner should see one normal delivery before being asked why an image can stall. Explain HTTP, the connection, and the transport jobs within that story. Tie each term to an actual action before asking the viewer to reason with it.

Have a fresh reviewer reconstruct the story from the draft without using the lesson, private notes, or author explanations. Use a separate review agent where available. If the reviewer has to supply a missing premise, revise the script. Confirm every quoted line belongs to the exact script version.

Create `<lesson>.review.json` next to `<lesson>.json`. Run `sha256sum <lesson>.json` to get `scriptSha256`. Use cue IDs plus one-based beat numbers, for example `page-request:1`. A shot identifier is its variant, or its type when no variant is set. An evidence object contains `beat`, `quote` (an exact excerpt from the spoken version), `shot`, and `visibleAction`.

| Field | Contents |
|---|---|
| `scriptSha256` | SHA-256 of the reviewed lesson JSON. |
| `reviewMethod` | `fresh-viewer-pass`. |
| `audience` | The assumed starting knowledge. |
| `decisiveBeat` | First explanation beat that relies on the foundation and explains the mechanism or failure. |
| `questions.startingPoint`, `questions.actorsAndObjects`, `questions.normalFlow`, `questions.whatChanges` | An evidence object for each, plus the reviewer's `viewerAnswer` in plain language. The first three are before the decisive beat. |
| `prerequisites` | Array of objects with `term`, an `introduction` evidence object, and `firstDependentBeat`. Cover any unfamiliar term or operation needed for the causal story. |
| `verdict`, `blockers` | Set `ready` and an empty array only after correcting every blocker. |

`bash bin/build.sh examples/my-lesson.json` checks the review before it generates speech. The result is a candidate at `.work/<id>/candidate.mp4`.

## Check the candidate

Watch and listen from start to finish at normal speed. Scrub across the key state changes and confirm that the words, highlight, and object agree. Contact sheets and audio-presence checks are useful evidence, and a complete playback pass is required for the release command.

For the exact candidate export, make a playback review JSON file:

- `videoSha256` is the candidate file's SHA-256.
- Set `fullPlaybackWithSound` and `normalSpeed` to true only after doing those checks.
- Add `checks.groundwork`, `checks.decisiveHandoff`, `checks.payoff`, and `checks.finalNarration`. Each contains `atSeconds` and a concrete `observation`.
- Use an empty `blockers` array only when the candidate has passed.

Run `bash bin/release.sh <id> /absolute/path/to/playback-review.json` to place the reviewed export in `out/`. When full playback is unavailable, retain the candidate and disclose the missing check.

The program checks the existence, order, and version of the evidence. The reviewer judges whether the explanation makes sense and whether sound and picture actually match.
