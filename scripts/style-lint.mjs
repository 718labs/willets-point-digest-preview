#!/usr/bin/env node
// Willets Point Digest style lint — AI-tell caps codified Dec 19, 2026 (Akito-approved rule set).
// Usage: node scripts/style-lint.mjs [--strict] [file ...]
//   No files: lints every post in content/posts/.
//   Default: warnings only, exit 0. --strict: exit 1 if any post is over cap.
// Caps: em dashes <=3/post; banned tics = 0; paragraphs target <=70 words (warn >90);
//       actually/exactly/just combined <=8/post; colon setups <=3/post.
import { readFileSync, readdirSync } from 'node:fs';
import { join, basename } from 'node:path';

const POSTS_DIR = new URL('../content/posts/', import.meta.url).pathname;
const strict = process.argv.includes('--strict');
const args = process.argv.slice(2).filter((a) => a !== '--strict');
const files = args.length ? args : readdirSync(POSTS_DIR).filter((f) => f.endsWith('.html')).sort().map((f) => join(POSTS_DIR, f));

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

export function stripPost(raw) {
  const m = raw.match(/^<!--\n([\s\S]*?)\n-->\n?([\s\S]*)$/);
  const meta = m ? JSON.parse(m[1]) : {};
  const body = m ? m[2] : raw;
  const text = body.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
  const paras = [...body.matchAll(/<p[^>]*>([\s\S]*?)<\/p>/g)]
    .map((p) => p[1].replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim())
    .filter(Boolean);
  return { meta, body, text, paras };
}

export function lintPost(raw) {
  const { meta, text, paras } = stripPost(raw);
  const words = text ? text.split(' ').length : 0;
  const count = (re) => (text.match(re) || []).length;
  const emDashes = count(/—|&mdash;/g);
  const tics = {};
  let ticTotal = 0;
  for (const [re, label] of BANNED_TICS) {
    const n = count(re);
    if (n) { tics[label] = (tics[label] || 0) + n; ticTotal += n; }
  }
  const intensifiers = count(/\b(actually|exactly|just)\b/gi);
  const colons = count(/: /g);
  const paraWords = paras.map((p) => p.split(' ').length);
  const longParas = paraWords.filter((w) => w > 90).length;
  const meanPara = paraWords.length ? Math.round(paraWords.reduce((a, b) => a + b, 0) / paraWords.length) : 0;
  const oneSentence = paras.filter((p) => (p.match(/[.!?]["”']?\s/g) || []).length <= 1).length;
  const warnings = [];
  if (emDashes > 3) warnings.push(`em dashes ${emDashes} (cap 3)`);
  if (ticTotal > 0) warnings.push(`banned tics ${ticTotal}: ${Object.entries(tics).map(([k, v]) => `${k}×${v}`).join(', ')}`);
  if (intensifiers > 8) warnings.push(`actually/exactly/just ${intensifiers} (cap 8)`);
  if (colons > 3) warnings.push(`colon setups ${colons} (cap 3)`);
  if (longParas > 0) warnings.push(`${longParas} paragraph(s) over 90 words`);
  return { title: meta.title || '', words, emDashes, tics, ticTotal, intensifiers, colons, meanPara, paras: paras.length, oneSentence, warnings };
}

let totalWarnings = 0;
const totals = { posts: 0, words: 0, emDashes: 0, ticTotal: 0, intensifiers: 0, colons: 0, contrastTitles: 0 };
for (const f of files) {
  const r = lintPost(readFileSync(f, 'utf8'));
  totals.posts++; totals.words += r.words; totals.emDashes += r.emDashes;
  totals.ticTotal += r.ticTotal; totals.intensifiers += r.intensifiers; totals.colons += r.colons;
  if (/^[^.!?]+\.\s+[^.!?]+\.?$/.test(r.title.trim())) totals.contrastTitles++;
  if (r.warnings.length) {
    totalWarnings += r.warnings.length;
    console.log(`${basename(f)}\n  ${r.warnings.join('\n  ')}`);
  }
}
console.log(`\n${totals.posts} posts, ${totals.words} words | em dashes ${totals.emDashes} (${(totals.emDashes / totals.posts).toFixed(1)}/post) | banned tics ${totals.ticTotal} | actually/exactly/just ${totals.intensifiers} | colon setups ${totals.colons} | two-sentence titles ${totals.contrastTitles}/${totals.posts}`);
console.log(totalWarnings ? `${totalWarnings} warning(s)` : 'Clean: every post within caps.');
if (strict && totalWarnings) process.exit(1);
