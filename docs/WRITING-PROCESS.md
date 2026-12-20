# Willets Point Digest — Writing Process

Written December 20, 2026, so any AI (or human editor) picking up this blog
can run it the same way. This document describes the process as it operates.
Rules change only by explicit proposal to Akito and his approval. Do not
change, soften, or drop a rule inside a run because it seems convenient.

Current facts: anonymous Mets blog at
https://718labs.github.io/willets-point-digest/, repo
`718labs/willets-point-digest`, preview repo
`718labs/willets-point-digest-preview` kept in sync with live. The GitHub org
was renamed flushingledger → 718labs on December 19, 2026. Older references
to flushingledger in scheduled-job text are stale; 718labs is current, and
old flushingledger Pages URLs return 404. Local source of truth:
`~/workspace/willets-point-digest-live-node/` (posts in `content/posts/`,
glossary in `data/glossary.json`, build in `scripts/build.mjs`). The old
single-file `index.html` and `assets/feed.xml` in the repo are rollback
artifacts. Never edit them or integrate posts into them.

## Non-negotiables

- **Anonymous.** No byline, no writer name, no persona, no personal
  identifiers. Never "7 Train" externally. The name is W-I-L-L-E-T-S.
- **Approval gate.** Nothing goes public without Akito's approval. Drafts are
  staged, titles go to Akito, he approves, then integration and publishing
  happen. Scheduled runs never push.
- **Mets and baseball only.** No off-topic posts.
- **Never state "three posts a day"** anywhere on the site.
- **No photographic images** (copyright risk). Diagrams, charts, tables, and
  infographics are welcome when they add context. They are not required.
- **Manager is Andy Green.** Never grade Carlos Mendoza.
- **Protocol lock-in.** Agreed rules stay until Akito approves a change.

## The daily edition: three slots

Each edition has three posts, one per slot.

1. **Slot 1 — Right now (News).** Genuine news since yesterday if there is
   any: lockout development, transaction, roster move, verified by a live
   source. Breaking news replaces this slot only. In season, this slot
   becomes game coverage: who played well, win or lose, impact, injuries.
   With no news, pick the highest-priority unused current-state idea
   (lockout/CBA impact, a roster hole, a contract watch).
2. **Slot 2 — Story.** Advance the Story rotation one step from the previous
   run: Retrospective → Player (then) → Player (now) → Ownership →
   Ballpark → Fandom → repeat.
3. **Slot 3 — Analysis.** Advance the Analysis rotation one step: Stats
   explained → Money/CBA → Farm → Roster/strategy → History deep-dive →
   repeat.

Diversity checks before writing:

- No bucket appears twice in one day's three posts.
- No idea repeats within 30 days.
- Across the last 7 days, no Story bucket and no Analysis bucket runs more
  than twice.
- At least one post is a start-here idea until those flags are exhausted.
- If a check fails, take the next unused idea in the same bucket, or advance
  the rotation one step and retry.

## Queue and used-ideas log

- The queue is the master idea list at
  `~/workspace/user/files/willets-point-digest-post-ideas.md` — numbered
  ideas in buckets (Ownership, Retrospectives, Players then, Players now,
  Stats explained, Money/CBA/lockout, Farm, Citi Field/Willets Point,
  Fandom and culture, In season, plus recalibration additions), with
  start-here flags. Pick start-here flags first, then listed order.
- The used-ideas log at
  `~/workspace/goals/the-7-train-mets-blog/hidden_files/used-ideas.md`
  records idea numbers and dates already used. Read it before selecting.
  After choosing, append the three idea numbers and today's date.
- Read the current archive in `content/posts/` before selecting. Every post
  must be new. Two posts may touch the same season or topic; each must take
  a different story or angle. Overlap is fine, duplication is not.
- Add roughly one new idea to the queue per week from the news so the list
  never runs dry.

## Research, fact-checking, sources

- Check the latest Mets news with a live search before selecting Slot 1.
- Verify every fact against a live source before writing: roster status,
  stats, dates, transactions, quotes. Never invent quotes, dialogue, stats,
  or scenes. If a fact cannot be verified, leave it out.
- **Roster verification is mandatory.** Confirm every player's current team
  against a live source before placing him on a roster. Never list a traded
  player as a Met. (Standing example: Jett Williams was traded to the
  Brewers and must not appear as a current Met. Catcher, Francisco Alvarez
  and Luis Torrens, is a strength, not a hole.)
- Highlight full stat lines, not a single number. A home-run total travels
  with doubles and RBIs; a batting average travels with runs and steals.
- Every article ends with a Sources block naming the actual reporting
  sources, plus a fact-check note. RSS items list all of an article's
  reporting sources, not just Willets Point Digest.
- Connect current news to Mets history where it fits. The model: a Skubal
  labor post reaching back to Curt Flood and the reserve clause.
- Predictions are probabilities with evidence, never certainties, and never
  numeric percentage estimates. Frame likelihood in words.

## Legal care

- Publish only factual, public-record, attributed claims about identifiable
  people and organizations. No wrongdoing, dishonesty, or misconduct stated
  as fact without reputable sourced attribution. No rumors, no anonymous
  internet claims, no speculation about motives or private conduct as fact.
- On a controversy, report what named reputable outlets reported, attribute
  it, include the subject's response where one exists.
- Extra care on ownership history, the Madoff years, and CBA/lockout
  coverage: evidence-based, Mets-centered, not anti-owner. This is a fan
  site, not a place to bring people down. Emphasis on the baseball, not the
  person. If a story cannot be told safely on verified, attributed facts,
  pick a different story.
- Citi Field area development is a standing thread, covered factually and
  positively (Willets Point, the soccer stadium). The casino is covered only
  as attributed positions from named sources, without taking a side.
- Footer disclaimer stays: unofficial daily publication, not affiliated with
  or endorsed by the Mets or MLB.

## The Stories rule

Every Stories post takes one specific angle and tells a narrative. Research
real anecdotes and things the people involved actually said, fact-checked
against live sources. Recreate what they were feeling and thinking. Never
write an inning-by-inning or play-by-play retelling. Give the context of the
game or moment briefly, then make the decisive moment the heart of the
piece. Tell readers something they did not know. The rewritten Game 6 story
("Down to their last out") is the approved model.

## Voice

Plain editorial voice: stat-literate, opinionated, plain-spoken. Contractions,
varied sentence length, concrete names, numbers, and scenes. Real opinions,
earned by evidence. Never first person as a character.

Length: at least 800 words, no ceiling. A post runs as long as its story
needs. Substantive, never padded.

AI-speak rules are enforced by the style lint and documented in
[AI-SPEAK-ENGINE.md](AI-SPEAK-ENGINE.md). The short version:

- Em dashes at most 3 per post. Colon setups at most 3. Paragraphs target
  under 70 words, none over 90, with some one-sentence paragraphs.
- Banned tics at zero, including the announced-honesty family added
  December 20, 2026, and the cute-metaphor family ("wearing a costume" and
  its relatives; literal clothing actually worn is fine).
- Antithesis ("not X, but Y") is not a default move. Two-sentence contrast
  titles at most about one in three; rotate plain declarative, question,
  number-led, and quote-led titles.
- Closings rotate: end on a fact, date, quote, or open question at least
  half the time, not a thesis-restatement aphorism.
- Restructure, do not synonym-swap. The goal is a person with a point of
  view, not beating a detector.

## Glossary convention

Flag jargon casual fans may not know (CBA, WAR, OPS+, CBT, Rule 5,
qualifying offer, arbitration, and anything similar) with the site's term
button so it opens a plain-English explainer. Supply a short definition for
any new term introduced, added to `data/glossary.json`. Every metric entry
ends with how it is calculated. DRS has no public formula; explain how it is
built instead. Use "barrel rate," not "barrel." Hovered definitions stay
open until closed; clicking a term jumps to its full glossary entry.

## Tables and layout

Any table that might get cut off on a phone is horizontally scrollable.
Never squeeze a wide table to fit. Flexibility over fitting. Phone-first,
responsive, no horizontal scrolling for prose or code.

## Dates, times, order, RSS, homepage lead

Standing pattern for an edition, newest first:

- Slot 1 Right now: 11:10 AM ET, order 0, homepage lead.
- Slot 2 Story: 11:05 AM ET, order 1.
- Slot 3 Analysis: 11:00 AM ET, order 2.

Time format is `11:10 AM ET` with a space before AM/PM. A missing space once
produced invalid RSS dates. Before calling an edition live, verify all of
these agree: filename date, displayed date, time format, RSS pubDate,
homepage lead is the newest post, posts in correct order, preview in sync.

## Draft staging and the approval gate

1. The daily run (10:45am ET) stages three finished drafts in
   `~/workspace/goals/the-7-train-mets-blog/hidden_files/drafts/YYYY-MM-DD/`
   with titles, categories, dates/times, summaries, sources, fact-check
   notes, and any proposed glossary entries. It edits nothing public and
   pushes nothing.
2. Akito gets the three titles by chat around 11:00am and approves, or asks
   for changes. Nothing integrates before approval. Breaking news follows
   the same rule: he reads and approves first.
3. Run the style lint on drafts before titles go to Akito. Aim for zero
   warnings.

## Publish sequence (after approval)

1. Integrate approved posts as individual source files in `content/posts/`
   (HTML body with a JSON metadata comment: id, title, slug, date,
   displayDate, time, category, beat, excerpt, sources, sourcesText,
   factCheck, order) plus any new glossary entries in `data/glossary.json`.
2. Lint: `node scripts/style-lint.mjs`. Fix every banned tic; caps must hold.
3. Build: `BASE_PATH=/willets-point-digest node scripts/build.mjs`. RSS,
   archive, category pages, and sitemap are generated. Never hand-edit
   generated output in `dist/`.
4. Validate locally: post count, homepage lead and order, displayed dates,
   RSS item count and pubDates.
5. Push source to `718labs/willets-point-digest` main. GitHub Actions
   deploys to Pages. Push approval cards expire; if one expires unanswered,
   nothing was pushed. Say so plainly and retry only with Akito watching.
6. Sync the preview repo `718labs/willets-point-digest-preview` with the
   same source. A stale preview once convinced Akito posts were missing.
7. Verify live at https://718labs.github.io/willets-point-digest/ :
   homepage lead and order, each article page returns 200 with the correct
   date and time, RSS items and order, preview version matches live.
8. Announce completion to Akito immediately, with what was verified. If he
   reports a bug, test the live site with his exact input before answering.
   Never blame his cache first.

## Publish guard status

An expanded publish guard (build fails on duplicate same-date order numbers,
homepage lead not newest, out-of-order posts, bad time format) was prepared
and tested December 19, 2026, at
`workspace/proactivity/wpd-publish-guard/wpd-publish-guard.patch`. It is not
applied. Akito's decision is pending: apply and push with an approved
edition, apply locally only, or leave the build as is. Do not apply it
without his say-so. Until then, the manual verification list above is the
guard.

## Standing details worth knowing

- Schedule ticker: hidden until the season starts (Opening Day March 25,
  2027), then fills from MLB's Stats API. Shown only while the season is
  active.
- About page describes the blog and covers Mets history from 1962, no year
  list. Glossary page is standalone; no glossary section on the homepage.
- Read marks are stored by slug. Cache-busting build id and `version.json`
  keep readers off stale pages; do not remove that mechanism.
- 7 Line Army correction: pending Akito's approval since December 13, 2026.
  Do not edit until approved.
- TinyURLs still point at dead flushingledger URLs until Akito repoints
  them. Not an AI task; do not create replacements.
