# Willets Point Digest — Custom Node Prototype

Prototype built December 14, 2026 beside the live blog. It does not modify or publish to the live site.

## What it proves

- Extracts all 53 current posts into individual HTML source files.
- Extracts 122 glossary terms into `data/glossary.json`.
- Builds with dependency-free Node.js.
- Generates:
  - Homepage
  - 53 clean post pages
  - Archive
  - News, Stories, and Analysis category pages
  - Glossary
  - About
  - RSS at `assets/feed.xml`
  - Sitemap and robots file
  - Search index JSON
  - Old hash-link redirect map
- Validates required metadata, categories, duplicate slugs, sources, minimum body length, and undefined glossary terms.
- Preserves the current CSS and general visual identity.
- Keeps glossary modal, read state, Back to Top, and old hash-link compatibility in plain JavaScript.

## Measured output

- Current live `index.html`: 942,150 bytes
- Prototype homepage after visual-parity pass: 67,456 bytes (includes full sidebar, day sections, and category strip like the live homepage)
- Newest prototype post page: 16,590 bytes
- Generated files: 68
- RSS items: 53
- Sitemap URLs: 60
- Hash redirects: 53
- Missing internal links in validation: 0

## Commands

Extract from the current live source:

```bash
node scripts/extract-current-site.mjs
```

Build:

```bash
node scripts/build.mjs
```

Preview locally under the GitHub Pages project path:

```bash
mkdir -p /tmp/wpd-preview/willets-point-digest
cp -a dist/. /tmp/wpd-preview/willets-point-digest/
cd /tmp/wpd-preview
python3 -m http.server 8765
```

Then open `http://127.0.0.1:8765/willets-point-digest/`.

## Known prototype gaps

- Homepage, sidebar, day sections, category strip, archive, category, About, post, and glossary layouts now reuse the live CSS/classes and structure; final pixel comparison still needs a browser screenshot pass.
- Schedule ticker markup and MLB Stats API script are ported and remain hidden until the season/feed conditions show it.
- Read-state migration from old numeric IDs is not implemented.
- Deployment workflow is not included yet.
- Visual comparison on desktop/mobile still needs to be done before any cutover.
- Daily publishing integration is not yet wired to the staged-draft approval flow.

## Recommendation

Continue with custom Node if the prototype direction feels right. Next step is visual parity and deployment rehearsal in a separate preview repository, not cutover.
