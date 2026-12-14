(function(){
  var bar = document.getElementById('schedBar');
  var toggle = document.getElementById('schedToggle');
  var details = document.getElementById('schedDetails');
  var toggleText = document.getElementById('schedToggleText');
  var compactEl = document.getElementById('schedCompact');
  var gamesEl = document.getElementById('schedGames');
  var seriesEl = document.getElementById('schedSeries');
  if (!bar || !toggle || !details || !compactEl || !gamesEl) return;

  /* Collapsed by default: only the compact summary bar shows. Tapping it
     expands the full schedule; tapping again collapses it back. */
  function setCollapsed(collapsed){
    bar.setAttribute('data-collapsed', collapsed ? 'true' : 'false');
    details.hidden = collapsed;
    toggle.setAttribute('aria-expanded', collapsed ? 'false' : 'true');
    if (toggleText) toggleText.textContent = collapsed ? 'Show schedule' : 'Hide schedule';
  }
  toggle.addEventListener('click', function(){
    setCollapsed(bar.getAttribute('data-collapsed') !== 'false');
  });
  setCollapsed(true);

  /* ---- Live schedule, from MLB's public Stats API ----
     The bar stays hidden until Opening Day (March 25, 2027) and hides
     again after the World Series window. In season it fetches a rolling
     window (today through eight days out) on every page load, keeps only
     Mets games, and shows today's game plus the next five. Probable
     starters appear only when the feed lists them — the API leaves them
     out until clubs announce them. If the fetch fails for any reason
     (offline, cross-origin block, bad response), the bar stays hidden:
     no placeholder schedule is ever shown. */
  var METS_ID = 121;
  var SEASON_START = '2027-03-25';
  var SEASON_END = '2027-11-05';
  var SEP = ' \u00B7 ';
  var WEEKDAYS = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
  var MONTHS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];

  function etDateString(d){
    var parts = new Intl.DateTimeFormat('en-US', { timeZone:'America/New_York', year:'numeric', month:'2-digit', day:'2-digit' }).formatToParts(d);
    var o = {};
    for (var i = 0; i < parts.length; i++) o[parts[i].type] = parts[i].value;
    return o.year + '-' + o.month + '-' + o.day;
  }
  function addDays(iso, n){
    var p = iso.split('-');
    var d = new Date(Date.UTC(+p[0], +p[1] - 1, +p[2] + n));
    function pad(x){ return (x < 10 ? '0' : '') + x; }
    return d.getUTCFullYear() + '-' + pad(d.getUTCMonth() + 1) + '-' + pad(d.getUTCDate());
  }
  function dayLabel(iso, isToday){
    var p = iso.split('-');
    var d = new Date(Date.UTC(+p[0], +p[1] - 1, +p[2]));
    var s = WEEKDAYS[d.getUTCDay()] + ', ' + MONTHS[+p[1] - 1] + ' ' + (+p[2]);
    return isToday ? 'Today' + SEP + s : s;
  }
  function timeLabel(game){
    if (game.status && game.status.startTimeTBD) return 'Time TBD';
    var d = new Date(game.gameDate);
    if (isNaN(d.getTime())) return '';
    try {
      return new Intl.DateTimeFormat('en-US', { timeZone:'America/New_York', hour:'numeric', minute:'2-digit' }).format(d) + ' ET';
    } catch (e) { return ''; }
  }
  function lastName(full){
    if (!full) return '';
    var parts = String(full).split(' ');
    return parts[parts.length - 1];
  }
  function startersText(game){
    var away = game.teams.away.probablePitcher;
    var home = game.teams.home.probablePitcher;
    if (!away && !home) return '';
    return (away ? lastName(away.fullName) : 'TBD') + ' vs. ' + (home ? lastName(home.fullName) : 'TBD');
  }
  function matchup(game){
    return game.teams.away.team.abbreviation + ' @ ' + game.teams.home.team.abbreviation;
  }
  function statusNote(game){
    var st = (game.status && game.status.detailedState) || '';
    return (!st || st === 'Scheduled') ? '' : st;
  }
  function sepSpan(){
    var s = document.createElement('span');
    s.className = 'sc-sep';
    s.textContent = '\u00B7';
    return s;
  }

  function render(list, todayISO){
    var first = list[0];
    var g0 = first.game;
    var t0 = timeLabel(g0);
    var note0 = statusNote(g0);
    var st0 = startersText(g0);

    compactEl.textContent = '';
    compactEl.appendChild(document.createTextNode(first.date === todayISO ? 'Today ' : dayLabel(first.date, false) + ' '));
    compactEl.appendChild(sepSpan());
    compactEl.appendChild(document.createTextNode(' ' + matchup(g0)));
    if (t0){ compactEl.appendChild(sepSpan()); compactEl.appendChild(document.createTextNode(' ' + t0)); }
    if (note0){ compactEl.appendChild(sepSpan()); compactEl.appendChild(document.createTextNode(' ' + note0)); }
    if (st0){
      var ss = document.createElement('span');
      ss.className = 'sc-starters';
      ss.appendChild(sepSpan());
      ss.appendChild(document.createTextNode(' ' + st0));
      compactEl.appendChild(ss);
    }

    if (seriesEl){
      var metsHome = g0.teams.home.team.id === METS_ID;
      var opp = metsHome ? g0.teams.away.team : g0.teams.home.team;
      var oppName = opp.teamName || opp.name || opp.abbreviation;
      seriesEl.textContent = '';
      var b = document.createElement('b');
      b.textContent = metsHome ? 'At home: ' : 'On the road: ';
      seriesEl.appendChild(b);
      seriesEl.appendChild(document.createTextNode(metsHome ? oppName + ' at Mets' : 'Mets at ' + oppName));
      if (g0.venue && g0.venue.name) seriesEl.appendChild(document.createTextNode(SEP + g0.venue.name));
    }

    gamesEl.textContent = '';
    for (var i = 0; i < list.length; i++){
      var item = list[i];
      var g = item.game;
      var isToday = item.date === todayISO;
      var li = document.createElement('li');
      li.className = 'sched-game' + (isToday ? ' is-today' : '');
      var day = document.createElement('span');
      day.className = 'sg-day';
      day.textContent = dayLabel(item.date, isToday);
      li.appendChild(day);
      var t = timeLabel(g);
      var note = statusNote(g);
      var match = document.createElement('span');
      match.className = 'sg-match';
      match.textContent = matchup(g) + (t ? SEP + t : '') + (note ? SEP + note : '');
      li.appendChild(match);
      if (g.venue && g.venue.name){
        var ven = document.createElement('span');
        ven.className = 'sg-venue';
        ven.textContent = g.venue.name;
        li.appendChild(ven);
      }
      var st = startersText(g);
      if (st){
        var sp = document.createElement('span');
        sp.className = 'sg-starters';
        sp.textContent = 'Starters: ' + st;
        li.appendChild(sp);
      }
      gamesEl.appendChild(li);
    }

    bar.hidden = false;
  }

  var todayISO;
  try { todayISO = etDateString(new Date()); } catch (e) { return; }
  if (todayISO < SEASON_START || todayISO > SEASON_END) return;
  if (!window.fetch) return;

  var url = 'https://statsapi.mlb.com/api/v1/schedule?sportId=1&teamId=' + METS_ID +
            '&startDate=' + todayISO + '&endDate=' + addDays(todayISO, 8) +
            '&hydrate=probablePitcher';
  fetch(url).then(function(res){
    if (!res.ok) throw new Error('schedule feed status ' + res.status);
    return res.json();
  }).then(function(data){
    var games = [];
    var dates = (data && data.dates) || [];
    for (var i = 0; i < dates.length; i++){
      var dayGames = dates[i].games || [];
      for (var j = 0; j < dayGames.length; j++){
        var g = dayGames[j];
        if (g.teams && g.teams.home && g.teams.away &&
            (g.teams.home.team.id === METS_ID || g.teams.away.team.id === METS_ID)){
          games.push({ date: dates[i].date, game: g });
        }
      }
    }
    games.sort(function(x, y){ return x.game.gameDate < y.game.gameDate ? -1 : 1; });
    if (!games.length) return;
    render(games.slice(0, 6), todayISO);
  }).catch(function(){ /* feed unreachable: the bar stays hidden */ });
})();
