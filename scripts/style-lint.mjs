#!/usr/bin/env node
// Willets Point Digest style lint + AI-speak engine Phase 1 (built Dec 20, 2026).
// Usage: node scripts/style-lint.mjs [--strict] [--json] [file ...]
//   No files: lints every post in content/posts/.
//   Default: flag-only warn mode, exit 0. Nothing is auto-rewritten; a human
//   rules on every flag. --strict: exit 1 if any post has a warning or flag.
//   --json: machine-readable report.
// Caps (Dec 19, 2026, unchanged): em dashes <=3/post; banned tics = 0;
//   paragraphs target <=70 words (warn >90); actually/exactly/just <=8/post;
//   colon setups <=3/post.
// Phase 1 adds, per docs/AI-SPEAK-ENGINE.md and the Dec 20 evaluation:
//   structural signals that separated approved posts from pre-cleanup drafts
//   (mean paragraph length, colon rate, em-dash rate; short-sentence rate and
//   antithesis rate as weak cluster-only signals), rhetorical-move families
//   (announced honesty/importance/conclusion, throat-clearing, false-balance
//   scaffolding; cute-metaphor family stays in BANNED_TICS), position rules
//   and word boundaries, a quoted-speech exemption for move flags, and
//   normalization of curly punctuation and HTML entities before measuring.
//   Dropped after evaluation: sentence-length CV flag (did not separate),
//   aphoristic closer (fired on 20/71 approved), hedge stacking (never fired
//   on positives). Report leads with cluster count: distinct signals tripped.
import { readFileSync, readdirSync } from 'node:fs';
import { join, basename } from 'node:path';
import { pathToFileURL } from 'node:url';

const POSTS_DIR = new URL('../content/posts/', import.meta.url).pathname;

export const BANNED_TICS = [
  [/here'?s the (thing|part)/gi, "here's the thing/part"],
  [/here is the (thing|part)/gi, 'here is the thing/part'],
  [/sit with that/gi, 'sit with that'],
  [/read that again/gi, 'read that again'],
  [/the whole (thing|standoff|winter|job|box score|roster|story|point|picture|bargain|deal|season|winter|offseason|argument|case|mess|operation|enterprise|saga|affair|business)\b/gi, 'the whole ___'],
  [/the shape of/gi, 'the shape of'],
  [/\btells you\b/gi, 'tells you'],
  [/none of that/gi, 'none of that'],
  [/the part nobody/gi, 'the part nobody'],
  [/is not nothing/gi, 'is not nothing'],
  [/^start with\b/gim, 'Start with… opener'],
  [/wearing a costume|wearing [^.,;]{0,30}['’]s (clothes|suit|uniform|hat)|in disguise|dressed as|trench ?coat|wearing (a|the) [^.,;]{0,20}(costume|clothes)\b/gi, 'costume-metaphor family'],
  [/\bdelve[sd]?\b|\btapestry\b|\bpivotal\b|\bcrucial\b|\brobust\b|\bunderscore[sd]?\b|\btestament\b|\bshowcas\w+\b|\bseamless\b|\bfurthermore\b|\bmoreover\b/gi, 'AI vocabulary'],
  [/in today'?s (world|game|baseball)|\bit'?s worth noting\b|when it comes to|make no mistake|in conclusion/gi, 'stock transition'],
  [/worth (naming|saying plainly|stating plainly)|let'?s be honest|to be honest|in all honesty|plainly put|simply put/gi, 'announced-honesty family'],
];

// Rhetorical-move families. Each pattern is matched per sentence, with word
// boundaries; `initial: true` requires a sentence-initial match (position
// rule). Matches inside double quotes are exempt (quoted speech).
export const MOVE_FAMILIES = [
  {
    category: 'announced-honesty',
    reason: 'Announces honesty instead of stating the point.',
    suggestion: 'Cut the announcement; keep the substance.',
    patterns: [
      /\bthe honest (answer|truth) is\b/i,
      /\bworth (naming|saying|stating)\b/i,
      /\blet'?s be honest\b/i,
      /\bto be honest\b/i,
      /\bin all honesty\b/i,
      /\b(plainly|simply) put\b/i,
    ],
    initialPatterns: [/^honestly,/i],
  },
  {
    category: 'announced-importance',
    reason: 'Tells the reader a point matters instead of making it matter.',
    suggestion: 'Cut the announcement; let the point stand.',
    patterns: [
      /\bwhat matters (here )?is\b/i,
      /\bthe (real|key|important|main) (question|point|thing|issue) is\b/i,
      /\bthis is (important|crucial|key|critical) because\b/i,
      /\bmake no mistake\b/i,
      /\bit'?s worth (noting|remembering)\b/i,
      /\bkeep in mind that\b/i,
      /\bhere'?s the (thing|part)\b/i,
    ],
    initialPatterns: [],
  },
  {
    category: 'announced-conclusion',
    reason: 'Narrates arriving at a verdict instead of presenting evidence.',
    suggestion: 'Cut the announcement; state the verdict or the evidence.',
    patterns: [
      /\bthe (bottom line|takeaway|upshot) is\b/i,
      /\bin short,/i,
      /\bin (sum|conclusion)\b/i,
      /\bat the end of the day\b/i,
      /\ball of which (means|says)\b/i,
      /\bwhich is to say\b/i,
    ],
    initialPatterns: [],
  },
  {
    category: 'throat-clearing',
    reason: 'Warms up instead of starting. Standing rule: cut, do not rework.',
    suggestion: 'Delete-test it: if the piece loses nothing, cut it.',
    patterns: [
      /\bwhen it comes to\b/i,
      /\bin today'?s (world|game|baseball)\b/i,
    ],
    initialPatterns: [
      /^start with\b/i,
      /^consider\b/i,
      /^before (we|you)\b/i,
      /^it'?s (easy|tempting|natural) to\b/i,
      /^there'?s a (reason|case)\b/i,
      /^in today'?s\b/i,
    ],
  },
  {
    category: 'false-balance',
    reason: 'Matching frames for two sides. Ask whether the evidence earned the symmetry.',
    suggestion: 'Keep only if the evidence is actually matched.',
    patterns: [
      /\bon (the )?one hand\b[\s\S]*\bon the other\b/i,
      /\bcritics (say|argue|point)\b[\s\S]*\bsupporters (say|argue|point)\b/i,
      /\bsome (see|view)\b[\s\S]*\bothers (see|view)\b/i,
    ],
    initialPatterns: [],
    paragraphScope: true,
  },
];

const ENTITIES = {
  '&mdash;': '—', '&ndash;': '–', '&hellip;': '…', '&rsquo;': "'", '&lsquo;': "'",
  '&ldquo;': '"', '&rdquo;': '"', '&quot;': '"', '&apos;': "'", '&#39;': "'",
  '&amp;': '&', '&lt;': '<', '&gt;': '>', '&nbsp;': ' ',
  '&ntilde;': 'ñ', '&eacute;': 'é', '&aacute;': 'á', '&iacute;': 'í', '&oacute;': 'ó', '&uacute;': 'ú',
};

// Normalize before measuring: HTML entities, curly apostrophes/quotes.
// Evaluation bug: contraction counts read near zero on curly apostrophes and
// an entity broke a pattern match. Parse, then measure.
export function normalize(text) {
  let out = text;
  for (const [entity, ch] of Object.entries(ENTITIES)) out = out.split(entity).join(ch);
  out = out.replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)));
  out = out.replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)));
  return out
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/\s+/g, ' ')
    .trim();
}

function stripTags(html) {
  return normalize(html.replace(/<[^>]+>/g, ' '));
}

export function stripPost(raw) {
  const m = raw.match(/^<!--\n([\s\S]*?)\n-->\n?([\s\S]*)$/);
  const meta = m ? JSON.parse(m[1]) : {};
  const body = m ? m[2] : raw;
  const bodyStartLine = m ? raw.slice(0, raw.length - body.length).split('\n').length : 1;
  const text = stripTags(body);
  const paras = [];
  for (const p of body.matchAll(/<(p|li|h2|h3)[^>]*>([\s\S]*?)<\/\1>/g)) {
    const paraText = stripTags(p[2]);
    if (!paraText) continue;
    const line = bodyStartLine + body.slice(0, p.index).split('\n').length - 1;
    paras.push({ text: paraText, line, tag: p[1] });
  }
  // Plain-text input (drafts, tests): no block tags, treat lines as paragraphs.
  if (!paras.length && text) {
    raw.split(/\n\s*\n/).forEach((chunk, i) => {
      const t = normalize(chunk.replace(/<[^>]+>/g, ' '));
      if (t) paras.push({ text: t, line: i + 1, tag: 'p' });
    });
  }
  return { meta, body, text, paras };
}

// Sentence splitting that survives stat lines: decimals (.242, 3.42 ERA),
// abbreviations, initials. Protect periods, split, restore.
const PROTECT = '\u0001';
export function splitSentences(text) {
  const protectedText = text
    .replace(/(\d)\.(\d)/g, `$1${PROTECT}$2`)
    .replace(/\b(Mr|Mrs|Ms|Dr|St|Jr|Sr|vs|etc|No|approx)\./g, `$1${PROTECT}`)
    .replace(/\b([A-Z])\.([A-Z])\./g, `$1${PROTECT}$2${PROTECT}`)
    .replace(/\b([A-Z])\./g, `$1${PROTECT}`);
  return protectedText
    .split(/(?<=[.!?])["']?\s+(?=[A-Z0-9"'])/)
    .map((s) => s.split(PROTECT).join('.').trim())
    .filter(Boolean);
}

// Is the match at `index` inside double quotes in this sentence?
function insideQuotes(sentence, index, initiallyOpen = false) {
  let open = initiallyOpen;
  for (let i = 0; i < index && i < sentence.length; i++) {
    if (sentence[i] === '"') open = !open;
  }
  return open;
}

export function moveFlags(paras) {
  const flags = [];
  paras.forEach((para, paraIndex) => {
    const sentences = splitSentences(para.text);
    for (const family of MOVE_FAMILIES) {
      if (family.paragraphScope) {
        for (const re of family.patterns) {
          const match = para.text.match(re);
          if (match && !insideQuotes(para.text, match.index)) {
            flags.push({
              line: para.line, category: family.category,
              quote: sentences.find((s) => s.includes(match[0].slice(0, 24))) || para.text.slice(0, 160),
              reason: family.reason, suggestion: family.suggestion,
            });
            break;
          }
        }
        continue;
      }
      let quoteOpen = false;
      for (const sentence of sentences) {
        let hit = null;
        for (const re of family.initialPatterns) {
          const match = sentence.match(re);
          if (match) { hit = match; break; }
        }
        if (!hit) {
          for (const re of family.patterns) {
            const match = sentence.match(re);
            if (match && !insideQuotes(sentence, match.index, quoteOpen)) { hit = match; break; }
          }
        }
        quoteOpen = insideQuotes(sentence, sentence.length, quoteOpen);
        if (hit) {
          flags.push({
            line: para.line, category: family.category, quote: sentence,
            reason: family.reason, suggestion: family.suggestion,
            finalParagraph: paraIndex === paras.length - 1,
          });
        }
      }
    }
  });
  // Dedupe: one flag per sentence per category; announced-conclusion in the
  // final paragraph is noted as a summary closer.
  const seen = new Set();
  return flags.filter((f) => {
    const key = `${f.category}|${f.quote}`;
    if (seen.has(key)) return false;
    seen.add(key);
    if (f.category === 'announced-conclusion' && f.finalParagraph) {
      f.reason += ' Final paragraph: summary closer.';
    }
    delete f.finalParagraph;
    return true;
  });
}

// Banned-tic matches inside double quotes are quoted speech, not the
// writer's voice (normalization exposed one: a quoted "in today's game").
function countOutsideQuotes(text, re) {
  const global = new RegExp(re.source, re.flags.includes('g') ? re.flags : re.flags + 'g');
  let n = 0;
  for (const match of text.matchAll(global)) {
    if (!insideQuotes(text, match.index)) n++;
  }
  return n;
}

export function lintPost(raw) {
  const { meta, text, paras } = stripPost(raw);
  const words = text ? text.split(' ').length : 0;
  const per1000 = (n) => (words ? (n / words) * 1000 : 0);
  const count = (re) => (text.match(new RegExp(re.source, re.flags.includes('g') ? re.flags : re.flags + 'g')) || []).length;
  const emDashes = count(/—/g);
  const tics = {};
  let ticTotal = 0;
  for (const [re, label] of BANNED_TICS) {
    const n = countOutsideQuotes(text, re);
    if (n) { tics[label] = (tics[label] || 0) + n; ticTotal += n; }
  }
  const intensifiers = count(/\b(actually|exactly|just)\b/gi);
  const colons = count(/: /g);
  const paraWords = paras.filter((p) => p.tag === 'p').map((p) => p.text.split(' ').length);
  const longParas = paraWords.filter((w) => w > 90).length;
  const meanPara = paraWords.length ? Math.round(paraWords.reduce((a, b) => a + b, 0) / paraWords.length) : 0;
  const oneSentence = paras.filter((p) => splitSentences(p.text).length <= 1).length;

  const sentences = paras.flatMap((p) => splitSentences(p.text));
  const sentenceWords = sentences.map((s) => s.split(' ').length);
  const shortSentenceRate = sentences.length
    ? sentenceWords.filter((w) => w < 7).length / sentences.length : 0;
  const antithesis = count(/\bnot [^.,;]{1,40}, but\b|\b[^.,;]{1,40}, not [^.,;]{1,30}[.,]/gi);
  const metrics = {
    meanParaWords: meanPara,
    emDashRate: Number(per1000(emDashes).toFixed(2)),
    colonRate: Number(per1000(colons).toFixed(2)),
    shortSentenceRate: Number(shortSentenceRate.toFixed(3)),
    antithesisRate: Number(per1000(antithesis).toFixed(2)),
    // Measured only, never flagged (evaluation: did not separate the sets).
    sentenceLengthCV: sentenceWords.length > 1
      ? Number((Math.sqrt(sentenceWords.reduce((a, w) => a + (w - sentenceWords.reduce((x, y) => x + y, 0) / sentenceWords.length) ** 2, 0) / sentenceWords.length)
        / (sentenceWords.reduce((a, b) => a + b, 0) / sentenceWords.length)).toFixed(3))
      : 0,
  };

  const warnings = [];
  const signals = new Set();
  if (emDashes > 3) { warnings.push(`em dashes ${emDashes} (cap 3)`); signals.add('em-dash'); }
  if (ticTotal > 0) {
    warnings.push(`banned tics ${ticTotal}: ${Object.entries(tics).map(([k, v]) => `${k}×${v}`).join(', ')}`);
    signals.add('banned-tics');
  }
  if (intensifiers > 8) { warnings.push(`actually/exactly/just ${intensifiers} (cap 8)`); signals.add('intensifiers'); }
  if (colons > 3) { warnings.push(`colon setups ${colons} (cap 3)`); signals.add('colon'); }
  if (longParas > 0) { warnings.push(`${longParas} paragraph(s) over 90 words`); signals.add('long-paragraphs'); }

  // Structural signals (evaluation bands: approved mean paragraph 41–54
  // words, colon rate median 0.9/1000, em-dash rate 0; pre-cleanup drafts
  // 93–108 words, colon 5.0–7.0, em dash 0.6–10.5).
  const structural = [];
  if (meanPara > 70) {
    structural.push(`mean paragraph ${meanPara} words (approved posts 41–54; flag over 70)`);
    signals.add('paragraph-length');
  } else if (meanPara > 60) {
    structural.push(`mean paragraph ${meanPara} words (approved posts 41–54; warn over 60)`);
    signals.add('paragraph-length');
  }
  if (metrics.colonRate > 4 && !signals.has('colon')) {
    structural.push(`colon setups ${metrics.colonRate}/1000 words (approved median 0.9; flag over 4)`);
    signals.add('colon');
  }
  if (metrics.emDashRate > 3.5 && !signals.has('em-dash')) {
    structural.push(`em dashes ${metrics.emDashRate}/1000 words (approved median 0; flag over 3.5)`);
    signals.add('em-dash');
  }

  const flags = moveFlags(paras);
  for (const f of flags) signals.add(f.category);

  // Weak signals count only inside a cluster (evaluation: short-sentence
  // rate and antithesis separated weakly at best).
  const weak = [];
  if (signals.size > 0 && sentences.length >= 20 && shortSentenceRate < 0.08) {
    weak.push(`short-sentence rate ${metrics.shortSentenceRate} (flag under 0.08, cluster only)`);
    signals.add('short-sentences');
  }
  if (signals.size > 0 && metrics.antithesisRate > 2) {
    weak.push(`antithesis ${metrics.antithesisRate}/1000 words (flag over 2, cluster only)`);
    signals.add('antithesis');
  }

  return {
    title: meta.title || '', words, emDashes, tics, ticTotal, intensifiers,
    colons, meanPara, paras: paras.length, oneSentence, warnings,
    structural, weak, flags, metrics, cluster: signals.size,
    signals: [...signals],
  };
}

function main() {
  const strict = process.argv.includes('--strict');
  const json = process.argv.includes('--json');
  const args = process.argv.slice(2).filter((a) => a !== '--strict' && a !== '--json');
  const files = args.length ? args : readdirSync(POSTS_DIR).filter((f) => f.endsWith('.html')).sort().map((f) => join(POSTS_DIR, f));
  const totals = { posts: 0, words: 0, emDashes: 0, ticTotal: 0, intensifiers: 0, colons: 0, contrastTitles: 0, moveFlags: 0, flaggedPosts: 0, moveFlaggedPosts: 0 };
  const report = [];
  let totalIssues = 0;
  for (const f of files) {
    const r = lintPost(readFileSync(f, 'utf8'));
    totals.posts++; totals.words += r.words; totals.emDashes += r.emDashes;
    totals.ticTotal += r.ticTotal; totals.intensifiers += r.intensifiers; totals.colons += r.colons;
    totals.moveFlags += r.flags.length;
    if (r.flags.length) totals.moveFlaggedPosts++;
    if (/^[^.!?]+\.\s+[^.!?]+\.?$/.test(r.title.trim())) totals.contrastTitles++;
    const issues = r.warnings.length + r.structural.length + r.weak.length + r.flags.length;
    if (issues) { totals.flaggedPosts++; totalIssues += issues; }
    report.push({ file: basename(f), ...r });
    if (!json && issues) {
      console.log(`${basename(f)} — cluster: ${r.cluster} signal(s) [${r.signals.join(', ')}]`);
      for (const w of [...r.warnings, ...r.structural, ...r.weak]) console.log(`  ${w}`);
      for (const flag of r.flags) {
        console.log(`${basename(f)}:${flag.line}  [${flag.category}]`);
        console.log(`  "${flag.quote}"`);
        console.log(`  ${flag.reason} Suggested: ${flag.suggestion}`);
      }
    }
  }
  if (json) {
    console.log(JSON.stringify({ totals, posts: report }, null, 2));
  } else {
    console.log(`\n${totals.posts} posts, ${totals.words} words | em dashes ${totals.emDashes} (${(totals.emDashes / totals.posts).toFixed(1)}/post) | banned tics ${totals.ticTotal} | actually/exactly/just ${totals.intensifiers} | colon setups ${totals.colons} | two-sentence titles ${totals.contrastTitles}/${totals.posts}`);
    console.log(`move flags ${totals.moveFlags} in ${totals.moveFlaggedPosts}/${totals.posts} posts (flag-only; a human rules on each)`);
    console.log(totalIssues ? `${totalIssues} warning(s)/flag(s)` : 'Clean: every post within caps, no move flags.');
  }
  if (strict && totalIssues) process.exit(1);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main();
