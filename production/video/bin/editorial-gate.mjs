import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';

const requiredAnswers = ['startingPoint', 'actorsAndObjects', 'normalFlow', 'whatChanges'];
const foundations = requiredAnswers.slice(0, 3);

function need(condition, message) {
  if (!condition) throw new Error(message);
}

function filled(value) {
  return typeof value === 'string' && value.trim().length > 0;
}

function readJson(file) {
  need(file, 'Missing review or input file path.');
  return JSON.parse(readFileSync(file, 'utf8'));
}

function digest(file, alg = 'sha256') {
  return createHash(alg).update(readFileSync(file)).digest('hex');
}

function positions(lesson) {
  const beats = new Map();
  for (const chapter of lesson.chapters) {
    for (const cue of chapter.cues) {
      for (const [index, beat] of cue.beats.entries()) {
        const shot = cue.shots.findLast(shot => shot.at <= beat.at);
        beats.set(`${cue.id}:${index + 1}`, {
          chapter: chapter.role,
          index: beats.size,
          words: beat.spoken ?? beat.narration,
          shot
        });
      }
    }
  }
  return beats;
}

function checkEvidence(evidence, label, beats) {
  const beat = beats.get(evidence?.beat);
  need(beat, `${label}: point to an actual beat by cue ID and number.`);
  need(filled(evidence.quote) && beat.words.includes(evidence.quote.trim()),
    `${label}: cite the exact spoken words in ${evidence.beat}.`);
  need(evidence.shot === (beat.shot.variant ?? beat.shot.type),
    `${label}: identify the matching visual state or shot type.`);
  need(filled(evidence.visibleAction), `${label}: describe what the viewer sees happen.`);
  return beat;
}

function preflight(lessonFile, reviewFile) {
  const lesson = readJson(lessonFile);
  const review = readJson(reviewFile);
  need(review.scriptSha256 === digest(lessonFile), 'The script changed after review. Review this revision.');
  need(review.reviewMethod === 'fresh-viewer-pass', 'Do a separate fresh-viewer editorial pass.');
  need(review.verdict === 'ready' && Array.isArray(review.blockers) && review.blockers.length === 0,
    'Resolve all editorial blockers before recording.');
  need(filled(review.audience), 'State what the intended audience already knows.');
  const beats = positions(lesson);
  const decisive = beats.get(review.decisiveBeat);
  need(decisive?.chapter === 'explain', 'Mark the first explanation beat that depends on the groundwork.');
  for (const name of requiredAnswers) {
    const item = review.questions?.[name];
    need(filled(item?.viewerAnswer), `${name}: write what a beginner can actually explain from the video.`);
    const beat = checkEvidence(item, name, beats);
    if (foundations.includes(name)) {
      need(beat.index < decisive.index, `${name}: establish this before the mechanism or failure is explained.`);
    } else {
      need(beat.index >= decisive.index, 'whatChanges: show the difference at or after the decisive beat.');
    }
  }
  need(Array.isArray(review.prerequisites) && review.prerequisites.length > 0,
    'Identify the terms or mechanisms a viewer needs to understand the decisive moment.');
  const terms = new Set();
  for (const item of review.prerequisites) {
    need(filled(item.term) && !terms.has(item.term), 'Give each prerequisite a distinct, nonempty term.');
    terms.add(item.term);
    const introduced = checkEvidence(item.introduction, item.term, beats);
    const use = beats.get(item.firstDependentBeat);
    need(use && introduced.index < use.index, `${item.term}: establish it before the first beat that relies on it.`);
  }
  console.log(`Editorial preflight passed for ${lesson.id}. Groundwork and evidence are tied to this script revision.`);
}

function release(videoFile, reviewFile) {
  const review = readJson(reviewFile);
  need(review.videoSha256 === digest(videoFile), 'The video changed after review. Review this export.');
  need(review.fullPlaybackWithSound === true && review.normalSpeed === true,
    'Watch and listen to the complete candidate at normal speed before releasing it.');
  need(Array.isArray(review.blockers) && review.blockers.length === 0, 'Resolve all video review blockers.');
  for (const name of ['groundwork', 'decisiveHandoff', 'payoff', 'finalNarration']) {
    const item = review.checks?.[name];
    need(Number.isFinite(item?.atSeconds) && item.atSeconds >= 0 && filled(item.observation),
      `${name}: record an actual timestamp and what you verified there.`);
  }
  console.log('Editorial release check passed for this export.');
}

try {
  const [mode, input, review] = process.argv.slice(2);
  need(mode === 'preflight' || mode === 'release', 'Usage: node bin/editorial-gate.mjs preflight|release INPUT REVIEW');
  if (mode === 'preflight') preflight(input, review);
  else release(input, review);
} catch (error) {
  console.error(`Editorial gate: ${error.message}`);
  process.exitCode = 1;
}
