/* Meniu TV - ruleaza direct pe televizor (Vestel MB130, Chromium 53). Fara chei sau date personale. */
(function () {
  'use strict';
  var VERSION = 'v11';
  document.body.insertAdjacentHTML('beforeend', '<div id="bgp"></div><div id="hi"></div><div id="clock"></div><div id="date"></div><div id="sleep"></div><div id="msg"></div>' +
    '<div id="grid"></div><div id="panel"></div><div id="pvf"></div><div id="pvl"><b>&#9679;</b>LIVE TV</div><div id="ver"></div><div id="lastkey"></div>' +
    '<div id="hint">&#9668; &#9658; alegi &nbsp; OK deschide &nbsp; 1-7 direct &nbsp; Back = TV live</div>');
  document.getElementById('ver').textContent = VERSION;

  // ---------- setari salvate pe TV ----------
  var DEF = { bg: 'p:11.jpg', rotate: 'off', accent: '#aeb8cc', order: [], hidden: [], preview: false, jf: '' };
  function load() {
    var c = {};
    try { c = JSON.parse(localStorage.getItem('tvmenu') || '{}') || {}; } catch (e) { c = {}; }
    for (var k in DEF) if (!(k in c)) c[k] = DEF[k];
    return c;
  }
  var CFG = load();
  function save() { try { localStorage.setItem('tvmenu', JSON.stringify(CFG)); } catch (e) {} }

  // adresele serverului de acasa se seteaza o singura data, local: index.html#jf=192.168.x.x:port (optional &br=host:port pentru Browser rapid)
  (function () {
    var m = /[#&]jf=([^&]+)/.exec(location.hash), b = /[#&]br=([^&]+)/.exec(location.hash);
    if (m) CFG.jf = decodeURIComponent(m[1]);
    if (b) CFG.br = decodeURIComponent(b[1]);
    if (m || b) { save(); history.replaceState(null, '', location.pathname); }
  })();
  // Browser rapid: ruleaza pe acelasi server ca Filmele, portul 8792 (sau adresa din #br=)
  function fastBrowserUrl() {
    var h = CFG.br || (CFG.jf ? CFG.jf.split(':')[0] + ':8792' : '');
    return h ? 'http://' + h + '/?m=' + encodeURIComponent(location.href.split('#')[0]) : '';
  }

  // ---------- fundaluri ----------
  var PHOTOS = [];
  for (var i = 1; i <= 24; i++) PHOTOS.push('p:' + (i < 10 ? '0' : '') + i + '.jpg');
  var GRADS = [];
  for (i = 1; i <= 8; i++) GRADS.push('g:g' + i + '.jpg');
  var ALLBG = PHOTOS.concat(GRADS);
  var ROOT = '/';
  function bgUrl(id) { var p = id.split(':'); return ROOT + (p[0] === 'g' ? 'bg/gen/' : 'bg/photos/') + p[1]; }

  // ---------- placile ----------
  var TILES = [
    { id: 'movies', name: 'Filme', icon: '▶', color: '#7b4fd1' },
    { id: 'youtube', name: 'YouTube', icon: '▶', color: '#c4302b' },
    { id: 'netflix', name: 'Netflix', icon: 'N', color: '#b20710' },
    { id: 'tvlive', name: 'TV live', icon: '▣', color: '#1e8c5a' },
    { id: 'browser', name: 'Browser', icon: '\u25CE', color: '#3a7bd5' },
    { id: 'fastweb', name: 'Browser rapid', icon: '\u00BB', color: '#1a73e8' },
    { id: 'settings', name: 'Setari', icon: '⚙', color: '#4a5568' }
  ];
  function visibleTiles() {
    var byId = {}, out = [], j;
    for (j = 0; j < TILES.length; j++) byId[TILES[j].id] = TILES[j];
    for (j = 0; j < CFG.order.length; j++) if (byId[CFG.order[j]]) { out.push(byId[CFG.order[j]]); delete byId[CFG.order[j]]; }
    for (j = 0; j < TILES.length; j++) if (byId[TILES[j].id]) out.push(TILES[j]);
    return out.filter(function (t) { return t.id === 'settings' || CFG.hidden.indexOf(t.id) < 0; });
  }

  // ---------- actiuni TV ----------
  function msg(s, ms) {
    var m = document.getElementById('msg'); m.textContent = s;
    clearTimeout(msg.t); msg.t = setTimeout(function () { m.textContent = ''; }, ms || 4000);
  }
  function go(url, label) {
    // acelasi mecanism ca portalul Vestel: simpla navigare; televizorul recunoaste adresele speciale
    msg((label || 'Se deschide') + '...');
    setTimeout(function () { location.href = url; }, 50);
  }
  function ensurePref() {
    var o = document.getElementById('tvPrefObj');
    if (!o) {
      o = document.createElement('object'); o.type = 'tvpreferencesstatus'; o.id = 'tvPrefObj';
      o.style.cssText = 'position:absolute;left:0;top:0;width:1px;height:1px;visibility:hidden';
      document.body.appendChild(o);
    }
    return o;
  }
  function exitToTv() {
    stopPreview();
    var tried = [];
    // 1) ca portalul Vestel: tvPrefObj.exitfromportal (pe acest model e proprietate numerica, deci de obicei nu face nimic)
    try { var o = ensurePref(), x = o.exitfromportal; tried.push('pref:' + typeof x); if (typeof x === 'function') { x.call(o); return; } } catch (e1) { tried.push('pref:err'); }
    // 2) functia documentata de Vestel pentru iesirea din aplicatie
    try { if (window.SmartTvA_API && SmartTvA_API.exit) { tried.push('smart'); SmartTvA_API.exit(); } } catch (e2) { tried.push('smart:err'); }
    // 3) inchiderea ferestrei browserului
    setTimeout(function () { try { window.close(); } catch (e3) {} }, 400);
    // daca suntem inca aici dupa 1.5 s, spune ce s-a incercat
    setTimeout(function () { msg('Iesirea la TV nu a reusit (' + tried.join(', ') + '). Apasa EXIT pe telecomanda.', 8000); }, 1500);
  }
  function getAutoOff() { try { return PowerSettings.getAutoTvOffMode(); } catch (e) { return -1; } }
  function autoOffLabel() { var m = getAutoOff(); return m === 0 ? 'oprit' : m > 0 ? m + (m === 1 ? ' ora' : ' ore') + ' fara activitate' : 'indisponibil'; }
  function setAutoOff(k) {
    try { var ok = PowerSettings.setAutoTvOffMode(k); msg(k ? 'Oprire automata dupa ' + k + (k === 1 ? ' ora' : ' ore') + ' fara activitate' : 'Oprire automata dezactivata'); return ok; }
    catch (e) { msg('Oprire automata indisponibila: ' + e); }
  }
  // indicator mic cu codul ultimei taste (pentru a descoperi butoanele telecomenzii)
  var keyBox = document.createElement('div');
  keyBox.style.cssText = 'position:absolute;right:40px;bottom:24px;font-size:20px;color:rgba(255,255,255,.55)';
  document.body.appendChild(keyBox);
  function showKey(c) { keyBox.textContent = 'tasta ' + c; clearTimeout(showKey.t); showKey.t = setTimeout(function () { keyBox.textContent = ''; }, 6000); }
  var SLEEP = [
    { label: 'Oprit', key: 'SLEEP_TIMER_OFF', min: 0 },
    { label: '30 min', key: 'SLEEP_TIMER_30_MIN', min: 30 },
    { label: '60 min', key: 'SLEEP_TIMER_60_MIN', min: 60 },
    { label: '90 min', key: 'SLEEP_TIMER_90_MIN', min: 90 },
    { label: '120 min', key: 'SLEEP_TIMER_120_MIN', min: 120 }
  ];
  function setSleep(s) {
    try {
      var ok = PowerSettings.setSleepTimer(PowerSettings[s.key]);
      var until = s.min ? Date.now() + s.min * 60000 : 0;
      localStorage.setItem('tvsleep', String(until));
      msg(s.min ? 'Televizorul se opreste in ' + s.min + ' minute' : 'Sleep timer oprit');
      return ok;
    } catch (e) { msg('Sleep timer indisponibil: ' + e); }
  }
  function sleepLeft() {
    var u = +localStorage.getItem('tvsleep') || 0, l = u - Date.now();
    return l > 0 ? Math.ceil(l / 60000) : 0;
  }

  // ---------- preview TV live ----------
  var vb = null;
  function startPreview() {
    if (vb) return;
    // obiectul video sta direct in body, fara parinte cu fundal/colturi rotunjite/overflow,
    // altfel TV-ul nu "decupeaza" imaginea (se aude, dar ramane negru)
    try {
      vb = oipfObjectFactory.createVideoBroadcastObject();
      placeHole(); vb.id = 'pv';
      vb.style.cssText = 'position:absolute;margin:0;padding:0;border:0;left:' + HOLE.x + 'px;top:' + HOLE.y + 'px;width:' + HOLE.w + 'px;height:' + HOLE.h + 'px';
      document.body.appendChild(vb);
      holeOn = true; layoutBg();
      // o singura linie de 2 px in culoarea temei, cu aceeasi rotunjire ca placile
      var f = document.getElementById('pvf'), lb = document.getElementById('pvl');
      f.style.left = HOLE.x + 'px'; f.style.top = HOLE.y + 'px'; f.style.width = HOLE.w + 'px'; f.style.height = HOLE.h + 'px';
      f.style.borderColor = CFG.accent; f.style.display = 'block';
      lb.style.left = HOLE.x + 'px'; lb.style.top = (HOLE.y - 30) + 'px'; lb.style.display = 'block';
      vb.bindToCurrentChannel();
    } catch (e) { msg('Preview indisponibil'); stopPreview(); }
  }
  function stopPreview() {
    if (vb) { try { vb.stop(); } catch (e) {} try { vb.parentNode.removeChild(vb); } catch (e) {} vb = null; }
    document.getElementById('pvf').style.display = 'none'; document.getElementById('pvl').style.display = 'none';
    holeOn = false; try { layoutBg(); } catch (e2) {}
  }

  // ---------- ecrane ----------
  var screen = 'main', sel = 0, els = [], items = [];
  var grid = document.getElementById('grid'), panel = document.getElementById('panel');

  function paintTiles() {
    var vt = visibleTiles(); grid.innerHTML = ''; els = [];
    for (var j = 0; j < vt.length; j++) {
      var d = document.createElement('div'); d.className = 't';
      d.innerHTML = '<div class="bar" style="background:' + vt[j].color + '"></div><div class="i">' + vt[j].icon + '</div>' + vt[j].name;
      grid.appendChild(d); els.push(d);
    }
    if (sel >= els.length) sel = 0;
    focusTile();
    return vt;
  }
  function focusTile() {
    for (var j = 0; j < els.length; j++) { els[j].className = 't'; els[j].style.background = ''; }
    if (els[sel]) { els[sel].className = 't on'; els[sel].style.background = CFG.accent; }
  }
  function openTile(t) {
    if (t.id === 'youtube') go('https://www.youtube.com/tv', 'Pornesc YouTube');
    else if (t.id === 'netflix') go('http://www.portaltv.tv/swf/netflix/netflix.swf', 'Pornesc Netflix');
    else if (t.id === 'browser') go('browser://open', 'Deschid browserul');
    else if (t.id === 'fastweb') {
      // interfata ruleaza pe aceasta adresa (aici telecomanda trimite toate tastele); paginile vin de la serverul de acasa
      if (fastBrowserUrl()) go('/browser/', 'Pornesc browserul rapid'); else msg('Browserul rapid nu este configurat pe acest televizor.');
    }
    else if (t.id === 'tvlive') exitToTv();
    else if (t.id === 'settings') showSettings();
    else if (t.id === 'movies') {
      if (CFG.jf) location.href = 'http://' + CFG.jf + '/media.html';
      else msg('Filmele nu sunt configurate pe acest televizor.');
    }
  }

  // setari: lista verticala de randuri, fiecare cu optiuni stanga/dreapta
  function rows() {
    var bgIdx = ALLBG.indexOf(CFG.bg); if (bgIdx < 0) bgIdx = 0;
    var left = sleepLeft();
    return [
      { label: 'Oprire automata TV', value: autoOffLabel(), opts: ['Oprit', '1 ora', '2 ore', '3 ore', '4 ore'],
        run: function (k) { setAutoOff(k); } },
      { label: 'Setari complete TV', value: 'imagine, sunet', run: function () { location.href = 'browser://localTV/settings'; } },
      { label: 'Preview TV live langa ceas', value: CFG.preview ? 'pornit' : 'oprit',
        run: function () { CFG.preview = !CFG.preview; save(); if (CFG.preview) startPreview(); else stopPreview(); } },
      { label: 'Fundal', value: (bgIdx + 1) + ' / ' + ALLBG.length, lr: function (d) { CFG.bg = ALLBG[(bgIdx + d + ALLBG.length) % ALLBG.length]; save(); applyBg(); } },
      { label: 'Fundal care se schimba singur', value: CFG.rotate === 'on' ? 'da' : 'nu', run: function () { CFG.rotate = CFG.rotate === 'on' ? 'off' : 'on'; save(); } },
      { label: 'Culoare evidentiere', value: CFG.accent, lr: function (d) {
          var A = ['#aeb8cc', '#4aa8ff', '#e0a030', '#4fd18b', '#d14f7b', '#ffffff'];
          var k = A.indexOf(CFG.accent); CFG.accent = A[(k + d + A.length) % A.length]; save(); } },
      { label: 'Inapoi la meniu', value: '', run: function () { leaveSettings(); } }
    ];
  }
  var sub = -1; // index optiune in randul curent (pentru sleep)
  function paintSettings() {
    items = rows(); var h = '<div class="ph">Setari</div>';
    // ecranul TV are 720 px: aratam doar 4 randuri in jurul celui selectat
    var VIS = 4, st = Math.max(0, Math.min(sel - 2, items.length - VIS)), en = Math.min(items.length, st + VIS);
    h += '<div class="more">' + (st > 0 ? '&#9650;' : '&nbsp;') + '</div>';
    for (var j = st; j < en; j++) {
      var it = items[j], on = j === sel;
      h += '<div class="row' + (on ? ' on' : '') + '"' + (on ? ' style="border-color:' + CFG.accent + '"' : '') + '><span class="rl">' + it.label + '</span><span class="rv">' + it.value + '</span>';
      if (it.opts && on) {
        h += '<div class="opts">';
        for (var o = 0; o < it.opts.length; o++) h += '<span class="op' + (o === sub ? ' on' : '') + '"' + (o === sub ? ' style="background:' + CFG.accent + ';color:#000"' : '') + '>' + it.opts[o] + '</span>';
        h += '</div>';
      }
      h += '</div>';
    }
    h += '<div class="more">' + (en < items.length ? '&#9660;' : '&nbsp;') + '</div>';
    panel.innerHTML = h;
  }
  function showSettings() {
    screen = 'settings'; sel = 0; sub = 0; grid.style.display = 'none'; panel.style.display = 'block'; document.getElementById('hint').style.display = 'none'; paintSettings();
    // tasta Back a TV-ului merge prin istoric (nu ajunge ca tasta la pagina): o intrare in plus o prinde popstate
    try { history.pushState({ s: 'settings' }, ''); } catch (e) {}
  }
  function leaveSettings() {
    if (history.state && history.state.s === 'settings') {
      try { history.back(); } catch (e) {}
      setTimeout(function () { if (screen === 'settings') showMain(); }, 400);
    } else showMain();
  }
  window.addEventListener('popstate', function () { if (screen === 'settings') showMain(); });
  function showMain() { screen = 'main'; sel = 0; panel.style.display = 'none'; grid.style.display = 'block'; document.getElementById('hint').style.display = 'block'; paintTiles(); }

  // ---------- fundal + ceas ----------
  // fundalul e desenat din 4 bucati in jurul ferestrei de previzualizare: sub video nu trebuie sa fie nimic opac,
  // altfel TV-ul pune imaginea sub pagina si se vede doar sunetul
  var BGP = document.getElementById('bgp'), pieces = [], HOLE = { x: 752, y: 64, w: 476, h: 268 } /* 16:9; stanga = placa 5, dreapta = placa Setari, sus = textul de salut; recalculat din placi in placeHole() */, RAD = 20, holeOn = false, bgSrc = '';
  var SW = 1280, SH = 720;
  for (var pi = 0; pi < 8; pi++) { var pd = document.createElement('div'); pd.style.position = 'absolute'; BGP.appendChild(pd); pieces.push(pd); }
  // fereastra se aliniaza cu placile reale: dreapta = marginea placii Setari, stanga = marginea unei placi (cat mai aproape de 476 px)
  function placeHole() {
    try {
      var ts = grid.children; if (ts.length < 2) return;
      var gl = grid.offsetLeft, right = gl + ts[ts.length - 1].offsetLeft + ts[ts.length - 1].offsetWidth, best = null;
      for (var i = 0; i < ts.length; i++) { var w = right - (gl + ts[i].offsetLeft); if (w >= 380 && w <= 520 && (!best || Math.abs(w - 476) < Math.abs(best - 476))) best = w; }
      if (!best) return;
      HOLE.x = right - best; HOLE.w = best; HOLE.h = Math.round(best * 9 / 16); HOLE.y = document.getElementById('hi').offsetTop;
    } catch (e) {}
  }
  function paintPiece(d, x, y, w, hh, mask) {
    if (w <= 0 || hh <= 0) { d.style.display = 'none'; return; }
    d.style.display = 'block'; d.style.left = x + 'px'; d.style.top = y + 'px'; d.style.width = w + 'px'; d.style.height = hh + 'px';
    d.style.backgroundColor = '#0b1224'; d.style.backgroundRepeat = 'no-repeat';
    d.style.backgroundSize = SW + 'px 420px, ' + SW + 'px ' + SH + 'px, ' + SW + 'px ' + SH + 'px';
    d.style.backgroundPosition = (-x) + 'px ' + (SH - 420 - y) + 'px, ' + (-x) + 'px ' + (-y) + 'px, ' + (-x) + 'px ' + (-y) + 'px';
    d.style.backgroundImage = 'linear-gradient(to top,rgba(6,10,24,.7),rgba(6,10,24,0)), linear-gradient(to right,rgba(6,10,24,.6) 0%,rgba(6,10,24,.3) 55%,rgba(6,10,24,.15) 100%)' + (bgSrc ? ', url(' + bgSrc + ')' : '');
    // colturile: opac doar in afara sfertului de cerc, ca imaginea TV sa para rotunjita ca placile
    d.style.webkitMaskImage = mask ? 'radial-gradient(circle at ' + mask + ', transparent ' + (RAD - 0.5) + 'px, #000 ' + RAD + 'px)' : '';
  }
  function layoutBg() {
    var h = HOLE, r = holeOn ? [[0, 0, SW, h.y], [0, h.y + h.h, SW, SH - h.y - h.h], [0, h.y, h.x, h.h], [h.x + h.w, h.y, SW - h.x - h.w, h.h]] : [[0, 0, SW, SH], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]];
    var base = holeOn ? 'transparent' : '#0b1224';
    document.documentElement.style.background = base; document.body.style.background = base;
    for (var i = 0; i < 4; i++) paintPiece(pieces[i], r[i][0], r[i][1], r[i][2], r[i][3], '');
    var c = [[h.x, h.y, '100% 100%'], [h.x + h.w - RAD, h.y, '0 100%'], [h.x, h.y + h.h - RAD, '100% 0'], [h.x + h.w - RAD, h.y + h.h - RAD, '0 0']];
    for (var j = 0; j < 4; j++) { if (holeOn) paintPiece(pieces[4 + j], c[j][0], c[j][1], RAD, RAD, c[j][2]); else pieces[4 + j].style.display = 'none'; }
  }
  function applyBg() {
    var t = new Image(), src = bgUrl(CFG.bg);
    t.onload = function () { bgSrc = src; layoutBg(); BGP.className = 'on'; };
    t.src = src; layoutBg();
  }
  var DAYS = ['duminica', 'luni', 'marti', 'miercuri', 'joi', 'vineri', 'sambata'],
      MON = ['ianuarie', 'februarie', 'martie', 'aprilie', 'mai', 'iunie', 'iulie', 'august', 'septembrie', 'octombrie', 'noiembrie', 'decembrie'];
  function p2(n) { return (n < 10 ? '0' : '') + n; }
  var lastRotate = Date.now();
  function tick() {
    var d = new Date(), h = d.getHours();
    document.getElementById('clock').textContent = p2(h) + ':' + p2(d.getMinutes());
    document.getElementById('hi').textContent = h < 5 ? 'Noapte buna' : h < 12 ? 'Buna dimineata' : h < 18 ? 'Buna ziua' : 'Buna seara';
    document.getElementById('date').textContent = DAYS[d.getDay()] + ', ' + d.getDate() + ' ' + MON[d.getMonth()] + ' ' + d.getFullYear();
    var l = sleepLeft(); document.getElementById('sleep').textContent = l ? 'Sleep: ' + l + ' min' : '';
    if (CFG.rotate === 'on' && Date.now() - lastRotate > 15 * 60000) {
      lastRotate = Date.now(); var k = PHOTOS.indexOf(CFG.bg); CFG.bg = PHOTOS[(k + 1) % PHOTOS.length]; save(); applyBg();
    }
  }

  // ---------- taste ----------
  function isBack(k) { return k === 8 || k === 27 || k === 461 || k === 10009 || k === 4 || k === 166; }
  var lastDown = { k: 0, t: 0 };
  function showLastKey(e) {
    var k = e.keyCode; if ((k >= 37 && k <= 40) || k === 13) return;
    var el = document.getElementById('lastkey'); el.textContent = 'tasta ' + k + (e.key ? ' (' + e.key + ')' : '') + ' / ' + e.type;
    clearTimeout(showLastKey.t); showLastKey.t = setTimeout(function () { el.textContent = ''; }, 8000);
  }
  // unele telecomenzi trimit doar keyup pentru Back
  window.addEventListener('keyup', function (e) {
    showLastKey(e);
    var k = e.keyCode;
    if (isBack(k) && !(lastDown.k === k && Date.now() - lastDown.t < 1500) && screen === 'settings') { leaveSettings(); e.preventDefault(); }
  }, true);
  function key(e) {
    var k = e.keyCode, handled = true;
    lastDown = { k: k, t: Date.now() }; showKey(k); showLastKey(e);
    if (screen === 'main') {
      var vt = visibleTiles();
      if (k === 37) sel = (sel + vt.length - 1) % vt.length;
      else if (k === 39) sel = (sel + 1) % vt.length;
      else if (k === 13) openTile(vt[sel]);
      else if (k >= 49 && k <= 57 && k - 49 < vt.length) { sel = k - 49; focusTile(); openTile(vt[sel]); }
      else if (isBack(k)) exitToTv();
      else handled = false;
      if (handled) focusTile();
    } else {
      var it = items[sel];
      if (k === 38) { sel = (sel + items.length - 1) % items.length; sub = 0; }
      else if (k === 40) { sel = (sel + 1) % items.length; sub = 0; }
      else if (k === 37 || k === 39) {
        var d = k === 39 ? 1 : -1;
        if (it.opts) sub = (sub + d + it.opts.length) % it.opts.length; else if (it.lr) it.lr(d);
      } else if (k === 13) { if (it.opts) it.run(sub); else if (it.run) it.run(); else if (it.lr) it.lr(1); }
      else if (isBack(k)) leaveSettings();
      else handled = false;
      if (handled && screen === 'settings') paintSettings();
    }
    if (handled) { e.preventDefault(); e.stopPropagation(); }
  }
  window.addEventListener('keydown', key, true);

  // ---------- start ----------
  applyBg(); tick(); setInterval(tick, 10000); showMain(); try { ensurePref(); } catch (e) {}
  if (CFG.preview) startPreview();
  window.addEventListener('pagehide', stopPreview);
  window.__tvmenu = { cfg: CFG, setSleep: setSleep, exitToTv: exitToTv, go: go, startPreview: startPreview, stopPreview: stopPreview };
})();
