import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';

const normalize = value => value.trim().replace(/\s+/g, ' ');
const hasText = value => typeof value === 'string' && value.trim().length > 0;

function requireCheck(condition, message) {
  if (!condition) throw new Error(message);
}

function audit(lessonPath, reviewPath) {
  requireCheck(lessonPath && reviewPath, 'Usage: check-lesson.mjs LESSON REVIEW_JSON');
  const standard = readFileSync(new URL('../VISUALS.md', import.meta.url), 'utf8');
  const approved = new Set(Array.from(standard.matchAll(/\/index\.html#([a-z-]+)\)/g), match => match[1]));
  const source = readFileSync(lessonPath);
  const text = normalize(source.toString('utf8'));
  const review = JSON.parse(readFileSync(reviewPath, 'utf8'));
  requireCheck(review.sourceSha256 === createHash('sha256').update(source).digest('hex'),
    'Review this revision of the lesson and update its SHA-256.');
  requireCheck(['mechanism', 'failure'].includes(review.kind), 'Declare whether this teaches a mechanism or a failure.');
  requireCheck(hasText(review.audience), 'Describe what the intended reader already knows.');
  requireCheck(review.verdict === 'ready' && Array.isArray(review.blockers) && review.blockers.length === 0,
    'Resolve the editorial blockers before release.');
  const evidence = ['opening', 'normalPath', 'turningPoint', 'internals', 'workedResult', 'boundary'];
  if (review.kind === 'failure') evidence.push('repair', 'repairFailure');
  for (const name of evidence) {
    const excerpt = review.evidence?.[name];
    requireCheck(hasText(excerpt) && text.includes(normalize(excerpt)),
      'Give a matching excerpt from the lesson for ' + name + '.');
  }
  requireCheck(Array.isArray(review.visuals), 'List the inline visuals, or use an empty list.');
  const questions = new Set();
  for (const visual of review.visuals) {
    requireCheck(approved.has(visual.id), 'Choose an approved visual: ' + visual.id);
    requireCheck(hasText(visual.question) && !questions.has(normalize(visual.question).toLowerCase()),
      'Give each visual a distinct learner question: ' + visual.id);
    questions.add(normalize(visual.question).toLowerCase());
  }
  const checks = ['readThrough', 'desktop', 'phone', 'links'];
  if (review.visuals.some(visual => visual.interactive)) checks.push('keyboard', 'untouchedControls');
  for (const name of checks) {
    requireCheck(hasText(review.checks?.[name]), 'Describe what you checked for ' + name + '.');
  }
  console.log('Lesson review evidence matches the source.');
}

try {
  audit(...process.argv.slice(2));
} catch (error) {
  console.error('Lesson review: ' + error.message);
  process.exitCode = 1;
}
