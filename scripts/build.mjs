import fs from 'node:fs';
import crypto from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dist = path.join(root, 'dist');
const basePath = process.env.BASE_PATH || '/willets-point-digest';
const siteUrl = 'https://718labs.github.io';
const categories = {
  news: { label: 'News', desc: 'What happened, as it happened — signings, the lockout, and the moves that change the roster.' },
  stories: { label: 'Stories', desc: 'Features and history — the people, the seasons, and the moments behind the headlines.' },
  analysis: { label: 'Analysis', desc: 'What it means — the money, the roster, and the negotiation underneath the news.' },
};

const esc = (s = '') => String(s).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
const url = (p = '/') => `${basePath}${p.startsWith('/') ? p : `/${p}`}`;
const postUrl = (post) => url(`/posts/${post.slug}/`);
const words = (html) => html.replace(/<[^>]+>/g, ' ').trim().split(/\s+/).filter(Boolean).length;
const readMins = (post) => Math.max(1, Math.round(words(`${post.body} ${post.sourcesText || ''} ${post.factCheck || ''}`) / 200));

function readPosts() {
  const dir = path.join(root, 'content/posts');
  return fs.readdirSync(dir).filter((f) => f.endsWith('.html')).map((file) => {
    const raw = fs.readFileSync(path.join(dir, file), 'utf8');
    const match = raw.match(/^<!--\n([\s\S]*?)\n-->\n([\s\S]*)$/);
    if (!match) throw new Error(`Missing JSON front matter in ${file}`);
    return { ...JSON.parse(match[1]), body: match[2].trim(), file };
  }).sort((a, b) => b.date.localeCompare(a.date) || a.order - b.order);
}

const glossary = JSON.parse(fs.readFileSync(path.join(root, 'data/glossary.json'), 'utf8'));
const posts = readPosts();
// Cache-busting build id: changes whenever posts or assets change, so readers
// never need a hard refresh to see a new edition.
const buildId = crypto.createHash('sha256')
  .update(posts.map((p) => `${p.slug}:${p.date}:${p.time}`).join('|'))
  .update(fs.readFileSync(path.join(root, 'assets/site.css')))
  .update(fs.readFileSync(path.join(root, 'assets/site.js')))
  .update(fs.readFileSync(path.join(root, 'assets/schedule.js')))
  .digest('hex').slice(0, 12);

function validate() {
  const errors = [];
  const slugs = new Set();
  for (const post of posts) {
    for (const field of ['id', 'title', 'slug', 'date', 'displayDate', 'time', 'category', 'beat', 'excerpt', 'sourcesText']) {
      if (!post[field]) errors.push(`${post.file}: missing ${field}`);
    }
    if (!categories[post.category]) errors.push(`${post.file}: invalid category ${post.category}`);
    if (slugs.has(post.slug)) errors.push(`${post.file}: duplicate slug ${post.slug}`);
    slugs.add(post.slug);
    if (!post.sources?.length) errors.push(`${post.file}: missing sources`);
    if (words(post.body) < 500) errors.push(`${post.file}: body under 500 words`);
    for (const match of post.body.matchAll(/data-term="([^"]+)"/g)) {
      if (!glossary[match[1]]) errors.push(`${post.file}: undefined glossary term ${match[1]}`);
    }
  }
  if (errors.length) throw new Error(errors.join('\n'));
}

function layout({ title, description, canonicalPath, body, usedTerms = [] }) {
  const newest = posts[0];
  const termData = Object.fromEntries(usedTerms.map((key) => [key, glossary[key]]));
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="color-scheme" content="light dark">
<meta name="theme-color" content="#002d72">
<link rel="icon" href="${url('/favicon-v2.ico')}?v=${buildId}" sizes="32x32">
<link rel="icon" type="image/png" href="${url('/assets/favicon-32-v2.png')}?v=${buildId}" sizes="32x32">
<link rel="icon" type="image/svg+xml" href="${url('/assets/favicon.svg')}?v=${buildId}">
<link rel="apple-touch-icon" href="${url('/assets/apple-touch-icon-v2.png')}?v=${buildId}">
<meta name="description" content="${esc(description)}">
<link rel="canonical" href="${siteUrl}${url(canonicalPath)}">
<link rel="alternate" type="application/rss+xml" title="Willets Point Digest — RSS Feed" href="${url('/assets/feed.xml')}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:type" content="website">
<meta property="og:url" content="${siteUrl}${url(canonicalPath)}">
<title>${esc(title)}</title>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Barlow+Condensed:wght@500;600;700&family=Barlow:ital,wght@0,400;0,500;0,600;0,700;1,400&family=Newsreader:ital,opsz,wght@0,6..72,400;0,6..72,500;0,6..72,600;1,6..72,400;1,6..72,500&display=swap" rel="stylesheet">
<link rel="stylesheet" href="${url('/assets/site.css')}?v=${buildId}">
</head>
<body>
<div class="progress" id="progress" aria-hidden="true"></div>
<header>
  <div class="masthead"><div class="masthead-inner">
    <a class="masthead-home" href="${url('/')}" aria-label="Willets Point Digest home">
      <svg class="diamond-mark" viewBox="0 0 100 100" aria-hidden="true"><rect x="22" y="22" width="56" height="56" rx="4" transform="rotate(45 50 50)" fill="none" stroke="#ffffff" stroke-width="4"/><circle cx="50" cy="24" r="5.5" fill="#ffffff"/><circle cx="76" cy="50" r="5.5" fill="#ffffff"/><circle cx="24" cy="50" r="5.5" fill="#ffffff"/><path d="M42 68 L58 68 L54 80 L46 80 Z" fill="#ff5910"/><circle cx="50" cy="50" r="4" fill="#ff5910"/></svg>
      <h1>Willets Point <span class="digest-word">Digest</span></h1>
    </a>
    <p class="masthead-meta">${new Date(`${newest.date}T12:00:00Z`).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' })} <span class="mm-sep">&bull;</span> Flushing, Queens</p>
  </div></div>
  <nav class="nav" aria-label="Blog sections"><div class="nav-inner">
    <a href="${url('/')}">Latest</a>
    <a href="${url('/category/news/')}">News</a>
    <a href="${url('/category/stories/')}">Stories</a>
    <a href="${url('/category/analysis/')}">Analysis</a>
    <a href="${url('/glossary/')}">Glossary</a>
    <a href="${url('/archive/')}">Archive</a>
    <a href="${url('/about/')}">About</a>
    <a class="rss-link" href="${url('/assets/feed.xml')}"><svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M4 4.4v3.1c7 0 12.5 5.5 12.5 12.5h3.1C19.6 11.4 12.6 4.4 4 4.4zm0 6.2v3.1a6.3 6.3 0 0 1 6.3 6.3h3.1c0-5.2-4.2-9.4-9.4-9.4zM6.2 15.6a2.3 2.3 0 1 0 0 4.6 2.3 2.3 0 0 0 0-4.6z"/></svg> RSS feed</a>
  </div></nav>
  <section class="sched-bar" id="schedBar" data-collapsed="true" aria-label="Mets schedule" hidden>
    <button type="button" class="sched-toggle" id="schedToggle" aria-expanded="false" aria-controls="schedDetails">
      <span class="sched-toggle-left"><span class="sched-kicker">Schedule</span><span class="sched-compact" id="schedCompact"></span></span>
      <span class="sched-toggle-action"><span class="sched-toggle-text" id="schedToggleText">Show schedule</span><span class="sched-chevron" aria-hidden="true">&#9662;</span></span>
    </button>
    <div class="sched-details" id="schedDetails" hidden><div class="sched-inner"><div class="sched-label"><span class="sched-series" id="schedSeries"></span></div><ul class="sched-games" id="schedGames"></ul></div><p class="sched-note">Schedule and probable starters: MLB Stats API, refreshed on each visit.</p></div>
  </section>
</header>
<main>
${body}
<footer>
  <span class="f-brand"><b>W</b> Willets Point Digest</span>
  <a class="rss-foot" href="${url('/about/')}">About</a>
  <a class="rss-foot" href="${url('/assets/feed.xml')}">RSS feed</a>
  <span>Willets Point, Queens &middot; ${esc(newest.displayDate)}</span>
  <p class="f-disclaimer">Willets Point Digest is an independent, unofficial fan publication. It is not affiliated with, endorsed by, or sponsored by the New York Mets or Major League Baseball.</p>
</footer>
</main>
<div class="gloss-backdrop" id="glossBackdrop" hidden>
  <div class="gloss-modal" role="dialog" aria-modal="true" aria-labelledby="glossTitle" aria-describedby="glossDef">
    <button type="button" class="gloss-close" id="glossClose" aria-label="Close definition">&times;</button>
    <p class="g-kicker">Glossary</p><h3 id="glossTitle">Term</h3>
    <p class="g-full" id="glossFull"></p><p class="g-def" id="glossDef"></p><p class="g-example" id="glossExample"></p>
    <div class="g-formula" id="glossFormula" hidden><span class="g-formula-label">The formula &mdash; for stat heads</span><span class="g-formula-body" id="glossFormulaBody"></span></div><p><a id="glossFullLink" href="${url('/glossary/')}">Full glossary entry</a></p>
  </div>
</div>
<button type="button" class="top-btn" id="topBtn">Back to top &uarr;</button>
<script>window.WPD_GLOSSARY=${JSON.stringify(termData)};window.WPD_BASE=${JSON.stringify(basePath)};window.WPD_BUILD=${JSON.stringify(buildId)};</script>
<script src="${url('/assets/site.js')}?v=${buildId}" defer></script>
<script src="${url('/assets/schedule.js')}?v=${buildId}" defer></script>
</body>
</html>`;
}

function card(post) {
  return `<a class="story-card" href="${postUrl(post)}">
    <span class="sc-kicker">${esc(categories[post.category].label)} · ${esc(post.beat)}</span>
    <span class="sc-title">${esc(post.title)}</span>
    <span class="sc-excerpt">${esc(post.excerpt)}</span>
    <span class="sc-meta">${esc(post.displayDate)} · ${readMins(post)} min read</span>
  </a>`;
}

function writePage(relative, html) {
  const file = path.join(dist, relative);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, html);
}

function buildHome() {
  const lead = posts[0];
  const groups = [...Map.groupBy(posts, (p) => p.displayDate).entries()];
  const sidebar = groups.map(([date, items]) => `
    <p class="side-day">${esc(date)}</p><ul>${items.map((post, i) => `<li><a href="${postUrl(post)}"${post === lead ? ' class="is-lead"' : ''}><span class="side-no">${i + 1}</span><span><span class="side-title">${esc(post.title)}</span><span class="side-meta">${categories[post.category].label} · ${readMins(post)} min read</span></span></a></li>`).join('')}</ul>`).join('');
  const sections = groups.map(([date, items], gi) => {
    const shown = gi === 0 ? items.slice(1) : items;
    if (!shown.length) return '';
    return `<section class="more-section"><div class="more-head"><h2>${gi === 0 ? 'More From Today' : esc(date)}</h2><span class="more-sub">${esc(date)} · ${items.length} post${items.length === 1 ? '' : 's'}</span></div><div class="story-grid${shown.length >= 3 ? ' three' : ''}">${shown.map(card).join('')}</div></section>`;
  }).join('');
  const latest = groups[0][1];
  const archive = `<div class="read-col" id="archiveCol"><p class="section-label" id="archive-label"><span class="n">Archive</span> Every post, by day</p><section class="archive-card" id="archive" aria-labelledby="archive-label">${archiveList(posts)}</section></div>`;
  const catStrip = Object.entries(categories).map(([key, cat]) => {
    const items = posts.filter((p) => p.category === key);
    return `<a class="cat-card" href="${url(`/category/${key}/`)}"><h3>${cat.label}</h3><p class="cat-desc">${esc(cat.desc)}</p><span class="cat-count">${items.length} posts · Browse ${cat.label} →</span><ul>${items.map((p) => `<li>${esc(p.title)}</li>`).join('')}</ul></a>`;
  }).join('');
  const weekday = new Date(`${lead.date}T12:00:00Z`).toLocaleDateString('en-US', { weekday: 'long', timeZone: 'UTC' });
  const body = `<div id="todayCol">
    <div class="today-top"><p class="section-label"><span class="n">Today</span> ${weekday}, ${esc(lead.displayDate)}</p><a class="rss-home-line" href="${url('/assets/feed.xml')}">RSS feed</a></div>
    <div id="today"><div class="hero-grid"><div class="hero-left">
      <article class="hero-main" id="heroMain" aria-labelledby="hero-title">
        <p class="hero-kicker"><span class="lead-badge">Lead Story</span><span>${esc(lead.displayDate)}</span><a class="cat-chip" href="${url(`/category/${lead.category}/`)}">${categories[lead.category].label}</a></p>
        <h2 class="hero-title" id="hero-title"><a href="${postUrl(lead)}">${esc(lead.title)}</a></h2>
        <p class="hero-excerpt">${esc(lead.excerpt)}</p>
        <p class="hero-meta"><span class="beat-tag">${esc(lead.beat)}</span><span>${esc(lead.displayDate)}</span><span>${readMins(lead)} min read</span></p>
        <a class="read-story" href="${postUrl(lead)}">Read the story →</a>
      </article>
      <div id="moreToday">${sections.split('</section>')[0]}</section></div>
      <div id="moreSections">${sections.split('</section>').slice(1).join('</section>')}</div>
      ${archive}
    </div>
    <aside class="sidebar" aria-label="All articles"><h2>All Articles</h2><p class="side-note">Every post, newest first. Each one opens on its own page.</p><div id="sidebarLists">${sidebar}</div><p class="side-foot">Looking for something older? <a href="${url('/archive/')}">Browse the full archive →</a></p></aside>
    </div>
    <section class="more-section" aria-labelledby="browse-cat"><div class="more-head"><h2 id="browse-cat">Browse by Category</h2><span class="more-sub">Every post, sorted by what it is</span></div><div class="cat-strip" id="catStrip">${catStrip}</div></section>
    </div></div>`;
  writePage('index.html', layout({ title: 'Willets Point Digest — A Daily Mets Blog', description: 'An independent, unofficial daily publication about the New York Mets, from Flushing, Queens.', canonicalPath: '/', body }));
}

function buildPosts() {
  for (const post of posts) {
    const usedTerms = [...new Set([...post.body.matchAll(/data-term="([^"]+)"/g)].map((m) => m[1]))];
    const sameDay = posts.filter((p) => p.date === post.date); const position = sameDay.indexOf(post) + 1; const body = `<div class="back-bar"><a class="back-link" href="${url('/')}">&larr; Back to homepage</a><a class="permalink-link" href="${postUrl(post)}">#${esc(post.slug)}</a></div><div class="read-col"><article class="post" id="${post.id}">
      <p class="post-kicker"><span class="post-no">Post ${position} of ${sameDay.length}</span><time datetime="${post.date}">${esc(post.displayDate)}</time><span class="read-state" data-state-for="${post.slug}">Unread</span></p>
      <h2 class="post-title">${esc(post.title)}</h2>
      <p class="post-meta"><span class="beat-tag">${esc(post.beat)}</span><span>${esc(post.displayDate)} · ${esc(post.time)}</span><span>${readMins(post)} min read</span><a class="cat-chip" href="${url(`/category/${post.category}/`)}">${categories[post.category].label}</a></p>
      <div class="post-body">
${post.body}
        <div class="sources-note"><p class="sources-label">Sources</p><p>${esc(post.sourcesText)}</p></div>
        ${post.factCheck ? `<div class="farm-note"><p class="farm-label">Fact-check note</p><p>${esc(post.factCheck)}</p></div>` : ''}
      </div>
      <div class="post-foot"><span class="endmark"><b>W</b> End of Post ${position} · ${esc(post.displayDate)}</span><a class="permalink-link" href="${postUrl(post)}">Permalink</a><button type="button" class="mark-btn" data-mark="${post.slug}" aria-pressed="false">Mark as read</button></div>
    </article></div>`;
    writePage(`posts/${post.slug}/index.html`, layout({ title: `${post.title} — Willets Point Digest`, description: post.excerpt, canonicalPath: `/posts/${post.slug}/`, body, usedTerms }));
  }
}

function archiveList(items) {
  const byDate = Map.groupBy(items, (p) => p.displayDate);
  return [...byDate.entries()].map(([date, dayPosts]) => { const d = new Date(`${dayPosts[0].date}T12:00:00Z`); const weekday = d.toLocaleDateString('en-US', { weekday: 'long', timeZone: 'UTC' }); const dayNo = Math.round((d - new Date('2026-12-02T12:00:00Z')) / 86400000) + 1; return `
    <div class="archive-day"><h3>${esc(date)}</h3><span class="dcount">${dayPosts.length} post${dayPosts.length === 1 ? '' : 's'}</span><p class="dnote">${weekday} · Day ${dayNo}${dayNo === 1 ? ' — the Digest begins here.' : ''}</p></div>
    <div class="archive-list">${dayPosts.map((post, i) => `<a href="${postUrl(post)}"><span class="a-no">${i + 1}</span><span><span class="a-title">${esc(post.title)}</span><span class="a-date">${esc(post.displayDate)} · <span class="a-cat">${categories[post.category].label}</span></span></span></a>`).join('')}</div>`; }).join('');
}

function buildArchiveAndCategories() {
  writePage('archive/index.html', layout({
    title: 'Archive — Willets Point Digest', description: 'Every Willets Point Digest post, by day.', canonicalPath: '/archive/',
    body: `<div class="archive-view-wrap"><div class="browse-head" style="margin-left:0;margin-right:0;"><a class="cat-chip" href="${url('/')}">&larr; Homepage</a><h2>Archive</h2><p>Every post, by day.</p></div><section class="archive-card">${archiveList(posts)}</section></div>`,
  }));
  for (const [key, cat] of Object.entries(categories)) {
    const items = posts.filter((p) => p.category === key);
    writePage(`category/${key}/index.html`, layout({
      title: `${cat.label} — Willets Point Digest`, description: cat.desc, canonicalPath: `/category/${key}/`,
      body: `<div class="browse-head"><a class="cat-chip" href="${url('/')}">&larr; All posts</a><h2>${cat.label}</h2><p>${esc(cat.desc)}</p></div><div class="browse-list">${items.map(card).join('')}</div><p class="browse-other">Browse another category: ${Object.entries(categories).map(([k,c]) => `<a class="cat-chip" href="${url(`/category/${k}/`)}">${c.label}</a>`).join('')} <a class="cat-chip" href="${url('/archive/')}">Archive</a></p>`,
    }));
  }
}

function buildGlossary() {
  const cards = Object.entries(glossary).sort((a, b) => a[1].name.localeCompare(b[1].name)).map(([key, term]) => `
    <article class="gloss-card" id="gloss-${esc(key)}"><h3>${esc(term.name)} ${term.abbr ? `<span class="g-abbr">${esc(term.abbr)}</span>` : ''}</h3>
    <p class="g-card-full">${esc(term.full || '')}</p><p>${esc(term.def || '')}</p>
    ${term.example ? `<p class="g-example">${esc(term.example)}</p>` : ''}</article>`).join('');
  writePage('glossary/index.html', layout({
    title: 'Glossary — Willets Point Digest', description: 'Baseball language in plain English.', canonicalPath: '/glossary/',
    body: `<div class="read-col"><p class="section-label"><span class="n">Glossary</span> The game, in plain English</p><p class="gloss-intro">Baseball runs on shorthand. Highlighted terms in posts open a short explainer; this glossary is the fuller reference behind it.</p><div class="gloss-grid">${cards}</div></div>`,
  }));
}

function buildAbout() {
  let about = fs.readFileSync(path.join(root, 'content/about.html'), 'utf8');
  about = about
    .replace('<div id="aboutView" hidden>', '<div id="aboutView">')
    .replace(/<div class="back-bar"[\s\S]*?<\/div>\s*$/, '')
    .replaceAll('href="#/today"', `href="${url('/')}"`)
    .replaceAll('href="#/archive"', `href="${url('/archive/')}"`)
    .replaceAll('href="#/glossary"', `href="${url('/glossary/')}"`)
    .replaceAll('href="#/rss"', `href="${url('/assets/feed.xml')}"`)
    .replaceAll('href="#/category/news"', `href="${url('/category/news/')}"`)
    .replaceAll('href="#/category/stories"', `href="${url('/category/stories/')}"`)
    .replaceAll('href="#/category/analysis"', `href="${url('/category/analysis/')}"`);
  writePage('about/index.html', layout({
    title: 'About — Willets Point Digest', description: 'About Willets Point Digest, an independent unofficial daily Mets publication from Flushing, Queens.', canonicalPath: '/about/', body: about,
  }));
}

function rfcDate(post) {
  const [time, meridiem] = post.time.replace(' ET', '').split(' ');
  let [hour, minute] = time.split(':').map(Number);
  if (meridiem === 'PM' && hour !== 12) hour += 12;
  if (meridiem === 'AM' && hour === 12) hour = 0;
  const offset = post.date >= '2026-11-01' && post.date < '2027-03-14' ? '-0500' : '-0400';
  const d = new Date(`${post.date}T${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}:00Z`);
  return d.toUTCString().replace('GMT', offset);
}

function buildFeedAndIndexes() {
  const items = posts.map((post) => `    <item>
      <title>${esc(post.title)}</title>
      <link>${siteUrl}${postUrl(post)}</link>
      <guid isPermaLink="false">${esc(post.slug)}</guid>
      <pubDate>${rfcDate(post)}</pubDate>
${post.sources.map((s) => `      <dc:source>${esc(s)}</dc:source>`).join('\n')}
      <description>${esc(`${post.excerpt} Sources: ${post.sources.join('; ')}.`)} </description>
    </item>`).join('\n');
  const feed = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:dc="http://purl.org/dc/elements/1.1/">
  <channel>
    <title>Willets Point Digest</title>
    <link>${siteUrl}${url('/')}</link>
    <description>An independent, unofficial daily publication about the New York Mets, from Flushing, Queens.</description>
    <language>en-us</language>
    <lastBuildDate>${rfcDate(posts[0])}</lastBuildDate>
${items}
  </channel>
</rss>\n`;
  fs.mkdirSync(path.join(dist, 'assets'), { recursive: true });
  fs.writeFileSync(path.join(dist, 'assets/feed.xml'), feed);

  const urls = ['/', '/archive/', '/glossary/', '/about/', ...Object.keys(categories).map((c) => `/category/${c}/`), ...posts.map((p) => `/posts/${p.slug}/`)];
  fs.writeFileSync(path.join(dist, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map((u) => `  <url><loc>${siteUrl}${url(u)}</loc></url>`).join('\n')}\n</urlset>\n`);
  fs.writeFileSync(path.join(dist, 'robots.txt'), `User-agent: *\nAllow: /\nSitemap: ${siteUrl}${url('/sitemap.xml')}\n`);
  fs.writeFileSync(path.join(dist, 'assets/search-index.json'), JSON.stringify(posts.map((p) => ({ title: p.title, slug: p.slug, date: p.date, category: p.category, excerpt: p.excerpt })), null, 2));
  fs.writeFileSync(path.join(dist, 'assets/hash-redirects.json'), JSON.stringify(Object.fromEntries(posts.map((p) => [p.slug, postUrl(p)])), null, 2));
  fs.writeFileSync(path.join(dist, '.nojekyll'), '');
}

validate();
fs.rmSync(dist, { recursive: true, force: true });
fs.mkdirSync(path.join(dist, 'assets'), { recursive: true });
fs.copyFileSync(path.join(root, 'assets/site.css'), path.join(dist, 'assets/site.css'));
fs.copyFileSync(path.join(root, 'assets/favicon.svg'), path.join(dist, 'assets/favicon.svg'));
fs.copyFileSync(path.join(root, 'assets/site.js'), path.join(dist, 'assets/site.js'));
fs.copyFileSync(path.join(root, 'assets/schedule.js'), path.join(dist, 'assets/schedule.js'));

// Raster favicons (Safari/iOS ignore SVG favicons). Embedded as base64 so the
// source stays text-only; written into dist on every build.
const ICON_B64 = {"favicon-32.png": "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", "apple-touch-icon.png": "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", "favicon.ico": "AAABAAIAEBAAAAAAIADnAgAAJgAAACAgAAAAACAAgQYAAA0DAACJUE5HDQoaCgAAAA1JSERSAAAAEAAAABAIBgAAAB/z/2EAAAKuSURBVHicXZNLaJRXFMd/536PyRgpMRETUVA3XZnookI2ig9Q0IVY0aAEdZGuJEEjRGrxETEpVPAVJRFdaFVEstCFCzFRfGG760apVSltCRInODbjPDLffN89Lr6ZMfGs7uL+z/3f8/8doeVALcY9jY12o9YDhEp9KoAIzK5hWiliShjnKjbc74JzBpwOtKQVsRhBiiF7O9ahCuevP8HUeFirABI/5P8AKkJzdwQKiAEwRrBBRDLhkv/jJAD1rYf4+H8Ok/Sxka0YsSAIzd1a8SYioIpmi5zp3Ubq/SQfM3m+W76EziO3yKsinoPaqgRTPZiKuMCFE238/c8E/afuMnjpAfcev2SwfydeGCGRje9ObyAi2GKI5qa40LeDV2/HOTd0H29+HYkF9QwP/87o0z8ZON6GzU1hgzB2W2mgQcjcWT5nj23n1ZtxBi6O4DTWUSoKxQK4TXO4dvMZL/56x9neNhqSPhqE5QbZAp3tK/n3eR/jqQwDQyP4TXVEgXBl0ShXFo8SBuDN+4bzQyOMpzL897yPzvaVkC3ggqAKnuOQnsyDapz9DCAUKc8oPZnHcxy0nGicQjFkYX0tvT2buffoJcPDv2GaGrDF8j8Tin2fZuvWVjauWcrRX+4wls5Bwo1nYJIeY+ksXYdvsWltM7vaV2M/TDCvJktTMoedSLHl+1a2rG+h6/BNxtJZTNIruyxzYByDLYU4QcDPx/awLPWQZY/7QeF+cxeZFds5+ONlcmowCbcKVJUDG1nEdYgSPj1Hb/A6+S2NDYbGuQa/ZRXdP/1KTgXjO9NojB3MQLlK46eAwQ1TNMyppe22QR3FeE5lH6ah3NJzCeN2EE19WSYRsBb1Z8eJFDJfI6w4NYINL7sQ7QNRxFTXWVXBCFLMxN5cd6ZYTAmiqxDt/wwAbDLExGimHAAAAABJRU5ErkJggolQTkcNChoKAAAADUlIRFIAAAAgAAAAIAgGAAAAc3p69AAABkhJREFUeJyVl3+IXFcVxz/33PdmdmZ2MjtZkmio1EBqG5M0aPYHxIJK7RYKbTDbEgRtfmyRWJXFbdYQQUNVDMmswSX4ozUmLbUirds/rChESkuLIfsjDcuGmpg1QdFUlHZ3djI/3rx37/WP2Z9tdmdyYGDezLv3+z3nnvM95yo4IvC0ZftXM4SZ7wCP4Ozd4BR1TIsAYKyt9yqgHEquAL/Hz/+IC8/m4YjUQLb2343ICyjdjq2Cq7+hiMIWg9r3VBxrXQMcBCQGzoxi7VeYyF1RbOttwXpv4DVtIyyFKDxQdb2nXKWjYyMAIyOTkIjVJ4BzOCL8pE9UGUeizwlGDqPjs+DKrweuRaHKVfoPdDH8Yi/DL/bSf6ALqVTRUo+3UijlE5ZCdHwbRg4rtvRdQ+ROnJmN0UrLFUSWbDbJP//8PeIxD4BSJeRj9z9N4WYFtOBcveNwFqXB2n8Iig04K/XA5wngmClUyN+s4GnB00Ii7pFMxnCVENF1t6k56qyg2CBAA9lTA1fO4koBp76/m1jM4w+vX+J3f7rI+N/e5bVffo10JoEpBQ2SAMAptvbVJaCUQnCYfJkzg/t4fGcbnY+dYGz4KniaVdkU54cOgoPO7hyFUhVJxLCmgWpqHLxUA3+kjbZdA4yN/h1/zSq8lhQzxYDOXTkAhof6SSfj2CBEpH4k6ibdAvj+Gnj3ABffvo7X2kwYGqLIIIkYhVKVzu4cKDj3ch8xEVQUIXUqY1kC9cCj0My/a41dIPHFHJnmJl44sQczU0Y5N5u8DRJQqqZyC2e+MvhiEjoZpzBT5sGen9P9hXs5c7IHky8hOETULRXGW/ygRWFCUyuLYoXTK4ArHHPRtQ4cChMZdCbJX9/5F+2PDjA2dBCAfb2nIdVUw/A1ZpFsL4mAKQZksymaPeH5kz3s3dm+rOfOaUwUx0RxnNMLe0QGryXFxbev09Y9wJ6d7Tx/sodmT8hmU5jZ/jEfcbb2ubnGcvBAF4d77qcUhKQSMbqe+BljI5N4relFngNOyOqAE+vPAdB3YwdTJg7KzouK52ui9wq0dWzk7KknKZarJOM+R3/1GgO/ODvfwERrwRYDOjs2knvqYVa3JLljXYa3Llxj7PzVJeC1kDmc0wyuP8eeNZfYs+YSg+vP4ZxGFmlaFBq81jRj56/y1oVr3LEuw+qWJLmnHqazYyO2GKC1LF8F5SAET0NdXV/BnANP1/ZaxjxjLJKKMzwySf+JVzm09/OkUk3cs2EtmdXN5G9WlqiaRaGUoffGDubi0ndjB0oZLAtpLlqISlUyq5u5Z8NaykFEsVjh2HOvMzwyiaTiGGNZKsWVKi2taTJNPn88/XWUgs5dy0irE7CzRSQRKLsE3JarpJMxhl/pxzl4aP9PyVdCpt8rQNPC7LCEgIiqgVRC0ukEw7NlNKfvOhnHRAbFXBnWllqncCjcB8GH+mfXD1AolKHJr/2/XBla61Ci0OkmCqWgJq3AyCv9rErGMTMltKdxTrBOE1mPyHpYV/vt1uA5CqUAnW5CifrQ6PahJHQOTLRIWh/9McVSlctnv8un7r0TM1VgXaJKVlfIerVPi66wNh5gKwHNyfgHwGvHZyJ7y3xesR2LFmw1gmrEr3+yl90Pbae9O8ex/CAdH61iQgEH2jdMTDXT9Z/HGBvqR3ANt+UVu6E1FvE1qsnny0+e4revjvDmy/3Ips/QEr5Pq1+l1Q9oYYYJ/XHeeOkQvrK3NRM0NpCIQpzDTBc5/cw32bfdEPZ8Gi+TBaA69T5u4E0mU5u5b+cPyZfC2xpI6hJw1mFR6EyS/d94hmfP/g9/0ycxhTymME1802beidZxX3eOfLHxaYhGR7I5U0ohJsKQ4DdbxvjSmqsQRoxmP8uDf9nM1Lv/RpqTjYID4OG43uhY7pzDag9NyONjd1H9wSG2fuIjdD1xhunyf28DfGEsV2z51jG8xLeJyrMXk/qmFDjjQDTia2w5QGK6setZzZMQL+ETlY8L2h7FBOP4SR/nwka6j3OgtEJhsNUA5UuD4M7hXIif9DHBONoeFcYHp0F2Y6NRvISP0vXvhbMkHAol0njDVFrhJXxsNAqym/HBaYEjwkTuCt7UA9jwOKjLoBpOzMa7tXKgLmPD43hTDzCRuwJH5P85ZylDruDLKwAAAABJRU5ErkJggg=="};
for (const [name, b64] of Object.entries(ICON_B64)) {
  const dest = name === 'favicon.ico' ? path.join(dist, 'favicon-v2.ico') : path.join(dist, 'assets', name.replace('.png','-v2.png'));
  fs.writeFileSync(dest, Buffer.from(b64, 'base64'));
  if (name === 'favicon.ico') fs.writeFileSync(path.join(dist, 'favicon.ico'), Buffer.from(b64, 'base64'));
}
buildHome();
buildPosts();
buildArchiveAndCategories();
buildGlossary();
buildAbout();
buildFeedAndIndexes();
fs.writeFileSync(path.join(dist, 'version.json'), JSON.stringify({ build: buildId, posts: posts.length, newest: posts[0].slug }));
console.log(`Built ${posts.length} posts, ${Object.keys(glossary).length} glossary terms.`);
console.log(`Homepage: ${fs.statSync(path.join(dist, 'index.html')).size} bytes`);
console.log(`Newest post: ${fs.statSync(path.join(dist, 'posts', posts[0].slug, 'index.html')).size} bytes`);
