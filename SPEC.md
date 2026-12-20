# Willets Point Digest — SPEC

Live: https://718labs.github.io/willets-point-digest/ (repo `718labs/willets-point-digest`, local source `~/workspace/willets-point-digest-live-node/`; preview repo `willets-point-digest-preview` kept in sync)

## Purpose / audience
Anonymous daily Mets blog. W-I-L-L-E-T-S. Never "7 Train" externally, no byline, no personal identifiers. Audience: Mets fans. Full editorial rules live in Akito's memory file `~/memory/topics/willets-point-digest.md`; this spec is the repo-level summary. Blog rules change only via explicit proposal + Akito approval.

## Documentation
- [docs/WRITING-PROCESS.md](docs/WRITING-PROCESS.md) — the full writing and publishing process, written so another AI can run the blog the same way: slots/rotation, queue, research and legal rules, approval gate, publish sequence.
- [docs/AI-SPEAK-ENGINE.md](docs/AI-SPEAK-ENGINE.md) — style lint + AI-speak engine Phase 1 (built Dec 20, 2026: structural signals, rhetorical-move families, cluster-first flag-only report), why ban lists are not enough, Layers 3–4 still proposed.

## Feature set (as built)
- Custom dependency-free Node build: `BASE_PATH=/willets-point-digest node scripts/build.mjs`. Posts in `content/posts/`, glossary in `data/glossary.json` (127 terms), output in `dist/`.
- 68 posts as of Dec 19, 2026. Smart rotation: Slot 1 Right now (News), Slot 2 Story, Slot 3 Analysis; no bucket twice a day, no idea repeat within 30 days. Never state "three posts a day" publicly. No photographic images.
- Daily schedule: drafts staged ~10:45am ET, three titles to Akito for approval; nothing goes live without his approval. Scheduled runs never push; after approval, integrate/build/validate/push (owner 718labs)/verify/sync preview.
- Date discipline: verify filename date, displayed date, time format (`11:10 AM ET`, with space), RSS date, homepage lead = newest, preview sync — before calling an edition live.
- Style lint: `node scripts/style-lint.mjs` (`--strict` exits 1). Caps from Dec 19, 2026 audit + full 68-post cleanup: em dashes <=3/post, banned tics zero, paragraphs <=90 words, actually/exactly/just <=8/post, colon setups <=3/post. Phase 1 engine built Dec 20, 2026 in the same script (flag-only warn mode, `--strict`/`--json` available; tests in `scripts/style-lint.test.mjs`). Run on every draft before titles go to Akito.

## Content rules
- Mets/baseball only. Verify roster/stats live; Sources + fact-check every article. Legal: factual and attributed only, especially lockout/labor coverage (evidence-based, Mets-centered, not anti-owner).
- Human voice, contractions, specifics. Banned AI tells: "wearing a costume" / "wearing [x]'s clothes" / "in disguise" family, verbal tics ("here's the thing", "the whole ___", "sit with that", "read that again", "start with…", "tells you", "none of that…"), antithesis titles at most ~1 in 3, em-dash density, thesis-aphorism closings as default. Closings rotate: fact, date, quote, open question.
- Manager is Andy Green; never grade Mendoza.

## Design / UX rules (718labs family)
- Responsive, modern, clean design; phone-first.
- Dark Grid family look where applicable; PNG favicon/apple-touch-icon (Safari ignores SVG-only favicons).
- No horizontal scrolling for code/content on a 360px phone; short code lines (<=41 chars) where code is shown.
- Content voice: plain, specific, no AI tells. Banned: "wearing a costume", "wearing [x]'s clothes", "in disguise" and that cute-metaphor family; verbal tics ("here's the thing", "the whole ___", "sit with that"); em-dash overuse; antithesis as a default move.

## Tech constraints
- Static site, vanilla JS, no build step, zero external requests.
- Deploy: GitHub Pages from `main` root under 718labs; relative paths only.

## Monetization stance
Free, anonymous. Audience first; sponsorship (not paywall) is the plausible model at this size. Not built.

## Open / next
- Publish-guard patch (build fails on duplicate order, wrong homepage lead, bad time format) prepared and tested, awaiting Akito's decision; not applied.
- 7 Line Army correction pending approval since Dec 13, 2026; do not edit until approved.
- TinyURL `tinyurl.com/wpdigest` still points at the dead flushingledger URL; Akito to repoint.
