// Tests for style lint + AI-speak engine Phase 1.
// Run: node --test scripts/style-lint.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { lintPost, splitSentences, normalize } from './style-lint.mjs';

const post = (paras) => paras.map((p) => `<p>${p}</p>`).join('\n');
const categories = (raw) => lintPost(raw).flags.map((f) => f.category);

test('known miss: announced-honesty sentence flags, fix clears it', () => {
  const bad = post(['That is worth naming plainly, because the extensions for Benge and Ewing can make the outfield sound finished.']);
  assert.ok(categories(bad).includes('announced-honesty'));
  const fixed = post(['The extensions for Benge and Ewing can make the outfield sound finished.']);
  assert.equal(lintPost(fixed).flags.length, 0);
  assert.equal(lintPost(fixed).ticTotal, 0);
});

test('seeded recall: move families and kept lint patterns flag', () => {
  const seeded = [
    ['The honest answer is that both lines are telling part of the truth.', 'announced-honesty'],
    ['What matters here is the walk rate, not the batting average.', 'announced-importance'],
    ['The bottom line is that second base has no starter.', 'announced-conclusion'],
    ['Consider the choice in front of him.', 'throat-clearing'],
    ["It's easy to roll your eyes at a guy making $50 million a year.", 'throat-clearing'],
    ['On one hand the glove plays. On the other hand the bat may not.', 'false-balance'],
    ["Here's the thing about second base.", 'announced-importance'],
  ];
  for (const [sentence, category] of seeded) {
    assert.ok(categories(post([sentence])).includes(category), `${category}: ${sentence}`);
  }
  // Eighth seeded case from the evaluation, hedge stacking, is dropped by
  // design: it never fired on positive drafts. Assert it stays unflagged.
  const hedged = post(['He could arguably perhaps become a somewhat useful regular.']);
  assert.equal(lintPost(hedged).flags.length, 0);
});

test('position rules and word boundaries prevent known false positives', () => {
  // Mid-word / non-initial "consider" must not flag.
  assert.equal(lintPost(post(['The Mets should reconsider him for the bench role.'])).flags.length, 0);
  // "in short supply" is not announced conclusion.
  assert.equal(lintPost(post(['Washington has arms, with certainty still in short supply.'])).flags.length, 0);
  // Mid-sentence "honestly," is not announced honesty.
  assert.equal(lintPost(post(['Fans drifted away, and honestly, some never came back.'])).flags.length, 0);
});

test('quoted speech is exempt from move flags and banned tics', () => {
  const quoted = post(['"I still consider myself a radio guy," he said. "It could be about a player in today’s game."']);
  const r = lintPost(quoted);
  assert.equal(r.flags.length, 0);
  assert.equal(r.ticTotal, 0);
  // Multi-sentence quote: exemption carries across sentences.
  const multi = post(['"There is a path here. But I think at the end of the day, there is a middle ground," he said.']);
  assert.equal(lintPost(multi).flags.length, 0);
});

test('normalization: curly punctuation and entities measure correctly', () => {
  assert.equal(normalize('let’s &mdash; “quoted” &rsquo;tis'), 'let\'s — "quoted" \'tis');
  const curly = post(['Let’s be honest about the rotation.']);
  assert.ok(categories(curly).includes('announced-honesty'));
  const entity = post(['That is worth naming plainly &mdash; the outfield looks finished.']);
  assert.ok(categories(entity).includes('announced-honesty'));
  assert.equal(lintPost(entity).emDashes, 1);
});

test('sentence splitting survives stat lines', () => {
  const sentences = splitSentences('Voit hit .242 in Brooklyn. His ERA was 3.42 over 30 games. Mr. Met approved.');
  assert.equal(sentences.length, 3);
  assert.ok(sentences[0].includes('.242'));
});

test('structural cluster: pre-cleanup shape trips multiple signals', () => {
  const longPara = Array(8).fill('The rotation question runs through every conversation about this roster and the winter has not answered it yet at all.').join(' ');
  const raw = post([longPara, longPara, longPara]);
  const r = lintPost(raw);
  assert.ok(r.cluster >= 1);
  assert.ok(r.signals.includes('paragraph-length'));
  assert.ok(r.metrics.meanParaWords > 70);
});

test('existing caps still enforced', () => {
  const raw = post(['One — two — three — four — five. Actually exactly just actually exactly just actually exactly just actually.']);
  const r = lintPost(raw);
  assert.ok(r.warnings.some((w) => w.includes('em dashes')));
  assert.ok(r.warnings.some((w) => w.includes('actually/exactly/just')));
});

test('approved corpus: false-positive rate measured', () => {
  const dir = new URL('../content/posts/', import.meta.url).pathname;
  const files = readdirSync(dir).filter((f) => f.endsWith('.html')).sort();
  assert.equal(files.length, 71);
  let moveFlags = 0;
  let flaggedPosts = 0;
  let ticTotal = 0;
  for (const f of files) {
    const r = lintPost(readFileSync(join(dir, f), 'utf8'));
    moveFlags += r.flags.length;
    if (r.flags.length) flaggedPosts++;
    ticTotal += r.ticTotal;
  }
  console.log(`approved corpus: ${moveFlags} move flags in ${flaggedPosts}/71 posts`);
  assert.equal(ticTotal, 0);
  // Evaluation burden was roughly one flag per nine posts; Phase 1 must not
  // exceed that on approved writing.
  assert.ok(flaggedPosts <= 8, `flagged ${flaggedPosts}/71 approved posts`);
});
