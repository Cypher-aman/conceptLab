# StackUnfold video authoring rules

Apply these rules whenever you create or revise a lesson for this kit. Treat the approved OSI storyboard and the framework renderer as the reference for pacing, composition, and simplicity.

1. Pick one concrete scenario with a clear question. Introduce it through an action the learner recognizes. Follow the same object, data, or state through the story.
2. Before the detailed explanation, show the full route or step sequence. Keep the steps available in the bottom rail. Highlight the current step as the narration and visuals move through the story.
3. Structure the lesson as hook, map, explanation, payoff, and recap. Give each step one job. For each explanation cue, show what acts, what it changes, and why the next step happens.
4. Build a storyboard. Cut between wide context, object close-ups, state changes, movement, and the outcome when those views explain different things. Avoid holding a full-slide diagram while the story moves elsewhere.
5. Keep an object recognizable across cuts. Anchor a travelling label and its dot to the same route. Show direction, the destination, and what changes at the handoff. Make reverse trips visibly reverse.
6. Use the Ink Blueprint paper backdrop, burnt-orange accents, and short fixed titles. Use short state labels and restrained highlights for taps. Draw technical objects as outlined symbols, show delivery through animated routes, and reserve orange for the active state. Keep the title, small gray StackUnfold lockup, and step rail outside the camera transform. Put short labels in the scene only when they explain the action.
7. Draft narration as a spoken explanation. Start with what happens and connect it to why. Work layer names and technical terms into complete sentences. Keep numbered labels on screen. Skip directions about where to look. Use short spoken beats and record them with the approved Kokoro voice. Give each cut, highlight, or change of state a beat at the point its narration begins. Put pronunciation hints in the beat’s optional `spoken` field. Deliver with narration and chapter markers. Release verification rejects subtitle tracks.
8. Verify essential technical details with reliable sources. If two jobs are easy to confuse, show both separately in the same scenario or use an explicitly labeled comparison. Include a failure or edge case when it explains the mechanism. Label teaching simplifications where introduced.
9. Resolve the opening question on screen. End with the transferable idea. Review the picture and speech together at each handoff, then render with the release checks.
10. When revising, preserve approved wording, timing, and scenes outside the requested change as far as the edit allows. Reuse cached beat audio when the spoken text is identical.

## Script and performance gate

Write the film script independently. Use the written lesson as a fact source only. Start with a recognizable action and follow one person, request, or object through the consequences. Read the script as spoken dialogue before generating audio. Rewrite paragraphs that sound like documentation, headings, or definitions in sequence.

For each beat, write what is true before the line, the exact spoken trigger, the visual action, and the state after it. Give every consequential shift its own cue even when the camera holds. Keep the old state visible while a payload travels. Show it arrive before updating the receiving node or declaring success. Do the same for the failure and cleanup.

Review the complete export with sound at normal speed. Then inspect before and after each key handoff against the spoken trigger. Audio-presence checks and contact sheets can support this review. If full playback with sound was unavailable, disclose that in delivery.

## Mandatory preflight and release

Run the [editorial review](EDITORIAL-REVIEW.md) before recording or rendering. Use one normal end-to-end run to establish the actors, data, and relevant mechanisms before the detailed failure explanation. A cold open can pose the question. Release only the exact export that was reviewed with sound at normal speed.

## Reference files

Read the reference in this order before authoring a new topic.

- The approved OSI film establishes the pacing, sound and look. Use the checked-in contact sheets and timeline for direct reference during authoring.
- [Beat timeline](reference/osi/TIMELINE.md) pairs the 66 spoken beats with the shot, highlight and visual action.
- [Second-by-second index](reference/osi/SECOND-BY-SECOND.csv) accounts for every second of the released file, including the first and final shots. It points to the corresponding tile in the [contact sheets](reference/osi/FRAMES.md).
- [Compiled storyboard](reference/osi/RENDER-TIMELINE.json) preserves the frame anchors and scene data. [Audio cue times](reference/osi/AUDIO-CUES.csv) show where each approved accent lands.
- [Binary Search](examples/binary-search-mini.json) shows how to use the same format with a different subject.

## Locked template

Keep the approved Ink Blueprint file in `public/stackunfold/ink-blueprint.png`. The opener, every lesson scene, and the closer use the same `BrandCanvas` component and file. Pass the lesson title as `openingTitle` when it differs from the lesson title. Reuse the bookend animation and SFX through the release build. Generate only subject-specific scene art when needed.

`release-profile.json` pins the asset bytes, frame sizes, bookend lengths, and voice. The preflight checks the asset hashes and rejects unknown lesson fields. A template revision requires an explicit template change, an updated profile, and a new reference comparison.

## Production specifications

| Item | Required treatment |
|---|---|
| Canvas | 1280 × 720 at 24 fps. Use the bundled Ink Blueprint backdrop and DM Sans. Keep the main canvas dark and the active element burnt orange. |
| Lesson chrome | Title at upper left, starting at x=54, y=33, size 32. Small gray outlined domino and StackUnfold wordmark at upper right. Step rail at y=650. The content between those anchors carries the story. |
| Opening | Use the supplied 54-frame Under the Hood animation. Change the title per lesson. Reuse the cover lift, orange pulse, and opening sound sequence. Start the spoken hook on the first body frame. |
| Closing | Use the supplied 66-frame closing animation. Keep the centered logo and “See what happens under the hood.” Use the matching closing sound sequence after the final spoken line. |
| Voice | Kokoro `af_heart` at 0.92 speed. Make each sentence flow naturally into the next. Keep the voice consistent from the first beat to the last. |
| Sound | Use taps for deliberate input, a short signal tone for a transfer, a soft loss cue where a delivery fails, a sweep for an opening or handoff, and a chime for a resolved state. Place each effect on the frame that changes and keep it below the voice. Use sparse effects. Keep the bed quiet. |
| Camera | Fixed by default. Use a single local focus only when an object’s small detail is the point of the shot. Keep titles, branding, and rail fixed when it happens. |
| Output | One chaptered H.264/AAC MP4, with no captions. Preserve the original reference as a separate file when you make a new lesson. |

## What to carry into any topic

- Follow a particular object through the story. In OSI that object is a sample of one photo, then a specific range of bytes, a segment, a packet, a local frame, and finally a signal. Show the object being wrapped, handed off, and uncovered, with values the learner can track. For a sort, the object could be an array item and its index. For a runtime, it could be a stack frame, a local variable, or a heap reference.
- Show every consequential handoff in order. Give each handoff an origin, destination, reason and observable result. If data is broadcast and later answered, show each relevant recipient seeing it and identify which one responds. If a packet goes through a router, show which header the router reads, which fields change, and what it sends next.
- Earn technical density one reveal at a time. In OSI the learner sees a sample byte become eight bits, and learns what copper, light, or radio carries. The loss example traces a known byte range, shows the gap and next expected byte, then shows the gap being repaired. The router example keeps the service IP in view as the link frame is replaced and the TTL changes.
- Give look-alike mechanisms their own visual cues. OSI keeps the JPEG format, transfer checkpoint, and TCP retry distinct. The receiver’s separate download also has its own route and connection details.
- Review the output from a beginner’s perspective. Use a new beat when a visual borrows unfamiliar terms or a handoff could appear to happen by itself. A teaching simplification should be visible at the moment it matters.

## Release gate

1. Validate the lesson JSON before generating speech. Use one narration beat for each cut or rail change. Verify that the build writes an MP4 in `out/`.
2. Scrub the full rendered video with audio on. At every cut and marker, compare the opening words of the spoken beat to the object, value or operation on screen. Verify the last spoken thought is audible and finishes before the closing animation. Listen to the opener and closer with the volume used for the lesson.
3. Watch the scene at small player size. Check the title and step rail stay fixed, the important payload and labels remain legible, and the moving dot actually reaches the recipient it represents. Inspect references and field values in technical close-ups.
4. Watch once at normal speed from the hook through the recap. Confirm each action explains the next one and the payoff answers the opening question. A successful render does not replace this editorial pass.
5. Keep the lesson JSON and compiled timing beside the release. Report the checks that ran and surface any incomplete audio, timing, or technical review before presenting a final export.
