import fs from 'node:fs';
import crypto from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dist = path.join(root, 'dist');
const basePath = process.env.BASE_PATH || '/willets-point-digest';
const siteUrl = 'https://flushingledger.github.io';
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
  }).sort((a, b) => a.order - b.order);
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
<link rel="icon" type="image/svg+xml" href="${url('/assets/favicon.svg')}?v=${buildId}">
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
