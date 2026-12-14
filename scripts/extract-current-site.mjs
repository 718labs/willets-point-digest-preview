import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';

const root = path.join(os.homedir(), 'workspace/willets-point-digest-prototype');
const source = fs.readFileSync(path.join(os.homedir(), 'workspace/willets-point-digest-github/index.html'), 'utf8');

function assignment(name, endMarker) {
  const start = source.indexOf(`var ${name} =`);
  if (start < 0) throw new Error(`Missing ${name}`);
  const valueStart = source.indexOf(name === 'POST_META' ? '[' : '{', start);
  const end = source.indexOf(endMarker, valueStart);
  if (end < 0) throw new Error(`Missing end marker for ${name}`);
  const code = source.slice(valueStart, end).trim().replace(/;$/, '') + (name === 'POST_META' ? ']' : '}');
  return Function(`return (${code})`)();
}

function decode(s) {
  return s
    .replace(/&#x27;/g, "'")
    .replace(/&#39;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, '&')
    .replace(/&middot;/g, '·')
    .replace(/&bull;/g, '•')
    .replace(/&mdash;/g, '—')
    .replace(/&ndash;/g, '–')
    .replace(/&rsquo;/g, '’')
    .replace(/&lsquo;/g, '‘')
    .replace(/&ldquo;/g, '“')
    .replace(/&rdquo;/g, '”');
}
function text(html) {
  return decode(html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim());
}
function isoDate(display) {
  const d = new Date(`${display} 12:00:00 UTC`);
  return d.toISOString().slice(0, 10);
}

const glossary = assignment('GLOSSARY', '\n  };\n\n  /* ---------------- render glossary page');
const meta = assignment('POST_META', '\n  ];\n  function sourcesFor');
const metaById = new Map(meta.map((m, order) => [m.id, { ...m, order }]));

const style = source.match(/<style>([\s\S]*?)<\/style>/)[1].trim();
fs.writeFileSync(path.join(root, 'assets/site.css'), `${style}\n`);
fs.writeFileSync(path.join(root, 'data/glossary.json'), `${JSON.stringify(glossary, null, 2)}\n`);

const articleRe = /<article class="post" id="(post-\d+)"[^>]*>([\s\S]*?)<\/article>/g;
let count = 0;
for (const match of source.matchAll(articleRe)) {
  const [, id, article] = match;
  const m = metaById.get(id);
  if (!m) throw new Error(`No metadata for ${id}`);
  const title = text(article.match(/<h2 class="post-title"[^>]*>([\s\S]*?)<\/h2>/)[1]);
  const metaLine = text(article.match(/<p class="post-meta">([\s\S]*?)<\/p>/)[1]);
  const time = metaLine.match(/(\d{1,2}:\d{2} [AP]M ET)/)?.[1] || '11:00 AM ET';
  const bodyMatch = article.match(/<div class="post-body">([\s\S]*?)(?:<div class="post-foot">|<p class="endmark">|$)/);
  if (!bodyMatch) throw new Error(`No body for ${id}`);
  let body = bodyMatch[1].trim().replace(/<\/div>\s*$/, '').trim();
  const sourcesMatch = body.match(/<div class="sources-note">[\s\S]*?<p>([\s\S]*?)<\/p>\s*<\/div>/) || body.match(/<section class="sources"><h2>Sources<\/h2><p>([\s\S]*?)<\/p>/);
  const factMatch = body.match(/<div class="farm-note">[\s\S]*?<p>([\s\S]*?)<\/p>\s*<\/div>/) || body.match(/<p class="fact-check">Fact-check note: ([\s\S]*?)<\/p>/);
  const sourcesText = sourcesMatch ? text(sourcesMatch[1]) : (m.sources || []).join('; ');
  const factCheck = factMatch ? text(factMatch[1]) : '';
  body = body
    .replace(/<div class="sources-note">[\s\S]*?<\/div>\s*/g, '')
    .replace(/<div class="farm-note">[\s\S]*?<\/div>\s*/g, '')
    .replace(/<section class="sources">[\s\S]*?<\/section>\s*/g, '')
    .trim();
  const front = {
    id,
    title,
    slug: m.slug,
    date: isoDate(m.date),
    displayDate: m.date,
    time,
    category: m.cat,
    beat: m.beat,
    excerpt: m.excerpt,
    sources: m.sources?.length ? m.sources : sourcesText.split(/;\s+/).map((s) => s.replace(/\.$/, '')).filter(Boolean),
    sourcesText,
    factCheck,
    order: m.order,
  };
  const file = `${front.date}-${front.slug}.html`;
  fs.writeFileSync(
    path.join(root, 'content/posts', file),
    `<!--\n${JSON.stringify(front, null, 2)}\n-->\n${body}\n`,
  );
  count++;
}
console.log(`Extracted ${count} posts and ${Object.keys(glossary).length} glossary terms.`);
