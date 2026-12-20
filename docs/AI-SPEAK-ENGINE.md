# AI-Speak Engine — Reducing Machine Habits in Digest Prose

Written December 20, 2026. This is the repo copy of the design, so any AI
working on this blog understands the current lint, why it is not enough, and
how the planned engine extends it. Full spec as proposed:
`~/workspace/your_files/ai-speak-engine-spec.md`. Status: Layers 1–4 are
proposed, not approved to build. The existing lint is live and mandatory.

## Worked example: the sentence that exposed the limit

On December 20, 2026, a published article contained this sentence:

> That is worth naming plainly, because the extensions for Benge and Ewing
> can make the outfield sound finished.

Akito caught it by ear and named it correctly: AI speak. The sentence
announces its own honesty instead of being honest. Cut the announcement and
the real sentence remains: "The extensions for Benge and Ewing can make the
outfield sound finished."

The style lint passed the original. No regex knew that exact wording. The
announced-honesty family was added to the lint the same day, a full scan of
71 posts found one more hit, and both were fixed. That fixes this phrasing
and its near relatives. It does not fix the next new phrasing of the same
move, or the next move entirely. That gap is the reason for this engine.

## Why ban lists are not enough

A ban list stops phrases already seen. AI-generated prose has habits below
the phrase level, and none of them need a banned word:

- Sentences cluster near one length.
- Paragraphs come out even, each opening with a topic sentence and closing
  with a small summary.
- Transitions arrive at regular intervals.
- The writer announces honesty, importance, or a conclusion before
  delivering any of them.
- Hedges stack: a claim qualified three times before it lands.
- Two sides get matching scaffolding whether or not the evidence matches.

All of those are measurable. The engine flags habits, not just strings.

## Current lint state (live, mandatory)

`node scripts/style-lint.mjs` — zero dependencies, run on every draft before
titles go to Akito. `--strict` exits 1 when any post is over cap.

Caps codified December 19, 2026, after a full cleanup of 68 posts (em dashes
634 → 45, banned tics 106 → 0, colon setups 515 → 87):

- Em dashes at most 3 per post.
- Banned tics at zero, matched by regex families in the script: verbal tics,
  stock transitions, AI vocabulary, the cute-metaphor family (banned
  December 19; literal clothing actually worn is fine), and the
  announced-honesty family (banned December 20: "worth naming", "worth
  saying plainly", "worth stating plainly", "let's be honest", "to be
  honest", "in all honesty", "plainly put", "simply put").
- actually/exactly/just combined at most 8 per post.
- Colon setups at most 3 per post.
- Paragraphs warned over 90 words, target under 70.

When Akito catches a new tic by ear: fix the instance, scan the full corpus
for the family, add the family to the lint and to the rule set, and record
the date. His ear is the detection layer of last resort; the goal is needing
it less.

## Design principles

1. **Flag for review, never auto-rewrite.** Every layer produces suspects
   with quoted text. A human rules on each one. Auto-rewriting flagged prose
   trades one machine voice for another.
2. **Clusters over single hits.** One em dash means nothing. Em dashes plus
   even paragraphs plus announced honesty in one draft means nobody edited
   it. Scores combine signals; single weak signals stay quiet.
3. **Calibrate on real writing, not guesses.** Thresholds come from the
   distribution of approved posts and human reference writing. A threshold
   nobody measured is a superstition with a number attached.
4. **The ear stays final.** The engine exists so nothing reaches Akito
   unexamined, not so his judgment gets replaced.
5. **Cheap layers run always, expensive layers run at draft stage.** Regex
   and statistics cost nothing. The model judge runs once per draft.

## The four layers (proposed)

### Layer 1 — Structural metrics

Pure statistics, no dependencies, no model calls. Each metric yields a
value, a calibrated band, and a flag outside the band on the machine side:
sentence-length variation, paragraph-length variation, short-sentence rate,
paragraph opener repetition, transition regularity, summary closers, list
density, em-dash and colon rates, antithesis rate, title form.

Calibration: run metrics over approved posts and over pre-cleanup text; set
bands so approved posts mostly pass and pre-cleanup posts mostly flag. A
metric that cannot separate the two sets gets dropped or weighted low.
Bands live in config with calibration date and corpus size.

### Layer 2 — Rhetorical-move detection

A move is a job a sentence does instead of saying something. Detection
combines pattern families (regex with slots) and positional heuristics.
Eight families: announced honesty, announced importance, announced
conclusion, throat-clearing openers, hedge stacking, false-balance
scaffolding, aphoristic closer, and the cute-metaphor family carried over
unchanged. Quoted speech and attributed claims are exempt from hedge flags.
Throat-clearing rule: cut, do not rework.

### Layer 3 — Reference corpus scoring

Does the draft read like writing already approved, or has it drifted toward
the machine average? Feature vector from Layers 1 and 2 plus basics
(contraction rate, word length, numbers and proper names per 1,000 words).
Score is distance from the approved-posts centroid, reported with the three
features driving it, in percentile language. No single pass/fail score.
Disagreements between Akito's ear and the engine get logged; that log is the
training signal for threshold changes. Recalibrate after every 20 new
approved posts.

### Layer 4 — Model judge

A model spots model habits when given narrow instructions and forced to
quote evidence. Draft stage only, after Layers 1–3. Output is a JSON list:
category, exact quoted sentence, one-line reason, suggested cut. Code
verifies every quote appears verbatim in the draft; invented quotes are
discarded. No praise, no summary, empty list is a valid answer. Akito rules
on each item; rejections feed the disagreement log. If the rejection rate
stays high after prompt tuning, the layer gets cut.

## Architecture sketch

Node ES modules, matching the existing build. Layers 1–3 zero dependencies;
sentence splitting must handle abbreviations, decimals in stat lines (.242,
3.42 ERA), and quoted speech, with fixtures. Layer 4 is one HTTPS call,
provider behind a config key, no SDK. All caps, bands, families, and
lexicons live in `config/rules.json` so rule changes are data edits Akito
can approve without reading code.

Report format, one block per flag: file and line, category, quoted sentence,
plain-English reason, suggested cut. Structural flags report metric, draft
value, and calibrated band instead of a quote.

Integration point is the slot the current lint already occupies: lint the
three staged drafts, attach the report to the draft package, aim for zero
flags before titles go to Akito. `--strict` in the build stays warn-only
until precision is proven, then Akito decides whether it blocks. The current
`style-lint.mjs` stays until Phase 1 reaches parity on its caps.

## Evaluation

- Positive set (should flag): pre-cleanup text from before December 19,
  2026. Save every raw draft from now on; the set grows for free.
- Negative set (should pass): approved posts, plus human reference writing.
- Edge set: the December 20 announced-honesty sentence, quoted speech with
  hedges, stat-heavy paragraphs, literal costume mentions that must not
  trip the metaphor family.

Precision means flags on approved writing that Akito agrees with. Recall
means known machine habits in the positive set that got flagged. Both are
measured against his rulings. Expect false positives; tune toward flagging,
keep the report short enough to read. No claim of detecting AI authorship.
The engine detects habits of unedited model prose. Edited model prose and
careful human prose converge, and that convergence is the goal.

## Phases

1. **Structural metrics and move families in the existing lint.** Extend
   `style-lint.mjs`: sentence splitting, Layer 1 with calibrated bands,
   Layer 2 families, quoted report format. About 2 sessions. Exit test:
   flags the December 20 sentence by family, passes the approved corpus at
   an agreed flag rate, keeps every current cap working.
2. **Corpus scoring.** Feature vector, centroid distance, drift report,
   disagreement log, recalibration command. 1–2 sessions.
3. **Model judge.** Prompt, verbatim-quote verification, report merge, cost
   measurement, rejection tracking. 1 session plus a week of real drafts.

Each phase is useful alone if the next never happens. Building any phase
needs Akito's approval first; this document is the design, not a work order.

## How another AI should use this

- Before showing Akito draft titles, run the lint. Fix banned tics by
  restructuring the sentence, not swapping synonyms.
- Read drafts once for moves, not words: announced honesty, announced
  importance, throat-clearing openers, summary closers. Delete the
  announcement; keep the substance.
- Vary sentence and paragraph length on purpose. Some one-sentence
  paragraphs. Short punches are allowed.
- When a flag and your judgment disagree, surface it rather than silently
  overriding. Akito rules.
- Never auto-rewrite published prose to chase a score. Fixes are minimal,
  factual content, quotes, stats, and sources preserved.
- New tic caught by ear: fix, corpus-scan, extend the family in the lint,
  update the rule set with the date. That loop is how the ban list stays
  honest while the engine is unbuilt.

## Anonymity boundary for any public version

If this engine is ever packaged publicly, examples must be generic: no
Digest posts, no Mets content, no cleanup numbers, calibration corpus never
ships. The decision to publish is Akito's, separate from building it for
private use.
