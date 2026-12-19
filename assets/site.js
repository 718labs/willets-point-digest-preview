(function () {
  var base = window.WPD_BASE || '';
  var glossary = window.WPD_GLOSSARY || {};

  // Freshness check: if this page came from a stale cache and a newer edition
  // has been published, reload once to pick it up. No hard refresh needed.
  if (window.WPD_BUILD) {
    fetch(base + '/version.json?t=' + Date.now(), { cache: 'no-store' })
      .then(function (r) { return r.json(); })
      .then(function (v) {
        if (v && v.build && v.build !== window.WPD_BUILD &&
            !sessionStorage.getItem('wpd-fresh-' + v.build)) {
          sessionStorage.setItem('wpd-fresh-' + v.build, '1');
          // Plain reload() can serve the same cached HTML on iOS Safari;
          // navigate to a cache-busted URL to force a fresh fetch.
          var u = new URL(window.location.href);
          u.searchParams.set('v', v.build);
          window.location.replace(u.toString());
        }
      })
      .catch(function () {});
  }

  if (window.location.hash && window.location.pathname.replace(/\/$/, '') === base.replace(/\/$/, '')) {
    var hash = decodeURIComponent(window.location.hash.slice(1));
    var routes = {
      archive: '/archive/',
      glossary: '/glossary/',
      about: '/about/',
      today: '/',
      rss: '/assets/feed.xml',
      '/category/news': '/category/news/',
      '/category/stories': '/category/stories/',
      '/category/analysis': '/category/analysis/'
    };
    if (routes[hash]) {
      window.location.replace(base + routes[hash]);
      return;
    }
    fetch(base + '/assets/hash-redirects.json')
      .then(function (r) { return r.json(); })
      .then(function (map) { if (map[hash]) window.location.replace(map[hash]); })
      .catch(function () {});
  }

  var backdrop = document.getElementById('glossBackdrop');
  var title = document.getElementById('glossTitle');
  var full = document.getElementById('glossFull');
  var def = document.getElementById('glossDef');
  var example = document.getElementById('glossExample');
  var fullLink = document.getElementById('glossFullLink');
  var close = document.getElementById('glossClose');
  var lastFocus = null;

  function closeGlossary() {
    backdrop.hidden = true;
    if (lastFocus) lastFocus.focus();
  }
  function openGlossary(key, el) {
    var term = glossary[key];
    if (!term) return;
    lastFocus = el;
    title.textContent = term.name + (term.abbr ? ' (' + term.abbr + ')' : '');
    full.textContent = term.full || '';
    def.textContent = term.def || '';
    example.textContent = term.example || '';
    fullLink.href = base + '/glossary/#gloss-' + key;
    backdrop.hidden = false;
    close.focus();
  }
  document.querySelectorAll('.term[data-term]').forEach(function (el) {
    el.addEventListener('click', function () { openGlossary(el.dataset.term, el); });
  });
  close.addEventListener('click', closeGlossary);
  backdrop.addEventListener('click', function (e) { if (e.target === backdrop) closeGlossary(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !backdrop.hidden) closeGlossary(); });

  var readKey = 'wpd-read-slugs';
  var read = [];
  try { read = JSON.parse(localStorage.getItem(readKey) || '[]'); } catch (e) {}
  function paintRead() {
    document.querySelectorAll('[data-state-for]').forEach(function (el) {
      el.textContent = read.includes(el.dataset.stateFor) ? 'Read' : 'Unread';
    });
    document.querySelectorAll('[data-mark]').forEach(function (el) {
      var isRead = read.includes(el.dataset.mark);
      el.textContent = isRead ? 'Mark as unread' : 'Mark as read';
      el.setAttribute('aria-pressed', String(isRead));
    });
  }
  document.querySelectorAll('[data-mark]').forEach(function (el) {
    el.addEventListener('click', function () {
      var slug = el.dataset.mark;
      read = read.includes(slug) ? read.filter(function (s) { return s !== slug; }) : read.concat(slug);
      try { localStorage.setItem(readKey, JSON.stringify(read)); } catch (e) {}
      paintRead();
    });
  });
  paintRead();

  var progress = document.getElementById('progress');
  var topBtn = document.getElementById('topBtn');
  function onScroll() {
    var h = document.documentElement;
    var max = h.scrollHeight - h.clientHeight;
    progress.style.transform = 'scaleX(' + (max > 0 ? h.scrollTop / max : 0) + ')';
    topBtn.classList.toggle('visible', h.scrollTop > 120);
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();
  topBtn.addEventListener('click', function () { window.scrollTo({ top: 0, behavior: 'smooth' }); });

  document.querySelectorAll('.post-body table').forEach(function (tbl) {
    if (tbl.parentNode.classList.contains('table-wrap')) return;
    var wrap = document.createElement('div');
    wrap.className = 'table-wrap';
    wrap.setAttribute('tabindex', '0');
    tbl.parentNode.insertBefore(wrap, tbl);
    wrap.appendChild(tbl);
  });
})();
