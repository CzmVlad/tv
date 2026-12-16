/* Browser rapid - interfata de pe televizor (Vestel MB130, Chromium 53: doar ES5).
   Pagina web ruleaza intr-un Chromium pe Acer; aici aratam imaginea ei, cursorul si bara in stil Chrome. */
(function () {
  'use strict';
  var W = 1280, H = 720, TOP = 88, VH = 632;
  function $(id) { return document.getElementById(id); }
  var root = $('r'), K = 1;
  function fit() { K = (window.innerWidth || W) / W; root.style.transform = root.style.webkitTransform = 'scale(' + K + ')'; }
  fit(); window.addEventListener('resize', fit);

  var P = {
    back: 'M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20v-2z',
    reload: 'M17.65 6.35A7.96 7.96 0 0 0 12 4a8 8 0 1 0 7.73 10h-2.08A6 6 0 1 1 12 6c1.66 0 3.14.69 4.22 1.78L13 11h7V4l-2.35 2.35z',
    close: 'M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z',
    starO: 'M22 9.24l-7.19-.62L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21 12 17.27 18.18 21l-1.63-7.03L22 9.24zM12 15.4l-3.76 2.27 1-4.28-3.32-2.88 4.38-.38L12 6.1l1.71 4.04 4.38.38-3.32 2.88 1 4.28L12 15.4z',
    star: 'M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z',
    add: 'M19 13h-6v6h-2v-6H5v-2h6V5h2v6h6v2z',
    lock: 'M18 8h-1V6A5 5 0 0 0 7 6v2H6a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V10a2 2 0 0 0-2-2zm-6 9a2 2 0 1 1 0-4 2 2 0 0 1 0 4zm3.1-9H8.9V6a3.1 3.1 0 0 1 6.2 0v2z',
    search: 'M15.5 14h-.8l-.3-.3A6.5 6.5 0 1 0 14 15.5l.3.3v.8l5 5 1.5-1.5-5-5zm-6 0a4.5 4.5 0 1 1 0-9 4.5 4.5 0 0 1 0 9z',
    info: 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm1 15h-2v-6h2v6zm0-8h-2V7h2v2z'
  };
  function svg(d, cls) { return '<svg viewBox="0 0 24 24"' + (cls ? ' class="' + cls + '"' : '') + '><path d="' + d + '"/></svg>'; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  // ---------- unde ruleaza: pe Acer (:8792) sau pe originea meniului (acolo TV-ul trimite toate tastele) ----------
  var BASE = '', onAcer = location.port === '8792', MENU = 'http://mb130.portaltv.tv/';
  try {
    var qa = /[?&]acer=([^&#]+)/.exec(location.search);
    if (qa) BASE = 'http://' + decodeURIComponent(qa[1]);
    else if (!onAcer) {
      var mc = JSON.parse(localStorage.getItem('tvmenu') || '{}') || {}, hh = mc.br || (mc.jf ? mc.jf.split(':')[0] + ':8792' : '');
      if (hh) BASE = 'http://' + hh;
    }
    if (!onAcer) MENU = location.protocol + '//' + location.host + '/';
    else {
      var mq = /[?&]m=([^&#]+)/.exec(location.search), ref = mq ? decodeURIComponent(mq[1]) : document.referrer;
      if (ref && ref.indexOf(location.host) < 0) localStorage.setItem('tvbrowser.menu', ref);
      MENU = localStorage.getItem('tvbrowser.menu') || MENU;
    }
  } catch (e) {}
  // HbbTV/OIPF: cere explicit tastele colorate si numerice (daca platforma are managerul de aplicatii)
  try {
    var am = document.createElement('object'); am.type = 'application/oipfApplicationManager'; am.style.cssText = 'position:absolute;width:0;height:0';
    document.body.appendChild(am);
    var ownApp = am.getOwnerApplication(document);
    if (ownApp && ownApp.privateData && ownApp.privateData.keyset) ownApp.privateData.keyset.setValue(0x1 | 0x2 | 0x4 | 0x8 | 0x10 | 0x20 | 0x40 | 0x80 | 0x100 | 0x200 | 0x400);
    if (ownApp && ownApp.show) ownApp.show();
  } catch (e) {}
  function exitToMenu() { toast('Înapoi la meniul TV…'); setTimeout(function () { location.href = MENU; }, 150); }

  // ---------- comunicare cu Acer ----------
  var queue = [], busy = false, rtt = 0;
  function xhr(method, url, body, cb, timeout) {
    var x = new XMLHttpRequest();
    x.open(method, url, true); if (!BASE || qa) x.setRequestHeader('X-TV', '1'); // cross-origin fara antet = fara cerere preflight x.timeout = timeout || 30000;
    x.onload = function () { var j = null; try { j = JSON.parse(x.responseText); } catch (e) {} cb(x.status === 200 ? null : (x.status || 'err'), j); };
    x.onerror = x.ontimeout = function () { cb('net', null); };
    x.send(body || null);
  }
  function cmd(o, cb) {
    var last = queue.length ? queue[queue.length - 1].o : null;
    if (o.t === 'move' && last && last.t === 'move') queue[queue.length - 1] = { o: o, cb: cb };
    else if (o.t === 'scroll' && last && last.t === 'scroll' && !o.page && !last.page) { last.dx += o.dx; last.dy += o.dy; } // derulari adunate, nu puse la coada
    else if (queue.length > 30) return; // Acer-ul nu tine pasul: nu mai adunam comenzi
    else queue.push({ o: o, cb: cb });
    pump();
  }
  function pump() {
    if (busy || !queue.length) return;
    var it = queue.shift(), t0 = Date.now(); busy = true;
    xhr('POST', BASE + '/cmd', JSON.stringify(it.o), function (err, j) {
      busy = false; rtt = Date.now() - t0;
      if (j && j.err) toast(j.err);
      if (it.cb) it.cb(err, j || {});
      pump();
    }, 15000);
  }

  // ---------- imaginea paginii (cadre trase pe rand, cu doua imagini ca sa nu clipeasca) ----------
  var lastInput = Date.now(), imgs = [$('f0'), $('f1')], front = 0, cid = String(Math.random()).slice(2, 10), frames = 0, fps = 0, lastFrameAt = 0, fseq = 0;
  function nextFrame() {
    if (vmode) return;
    var im = imgs[1 - front], t0 = Date.now();
    im.onload = function () {
      imgs[front].className = ''; im.className = 'vis'; front = 1 - front; frames++; lastFrameAt = Date.now();
      online(true);
      // TV-ul are procesor slab: la pagini animate decodarea continua il incetineste. Rar cand nu folosesti telecomanda.
      var since = Date.now() - lastInput, wait = since < 2500 ? Math.max(0, 50 - (Date.now() - t0)) : since < 15000 ? 250 : 600;
      if (wait) setTimeout(nextFrame, wait); else nextFrame();
    };
    im.onerror = function () { if (vmode) return; setTimeout(nextFrame, Date.now() - t0 > 15000 ? 50 : 1500); };
    im.src = BASE + '/frame?c=' + cid + '&s=' + (++fseq) + '&tv=1';
  }

  // ---------- mod video fluid: H.264 prin MediaSource, decodat hardware de televizor ----------
  var vmode = false, vid = $('vid'), vs = null, CODECS = ['video/mp4; codecs="avc1.42C01F"', 'video/mp4; codecs="avc1.42E01F"'];
  function videoCodec() {
    if (!window.MediaSource || !window.fetch) return '';
    for (var i = 0; i < CODECS.length; i++) try { if (MediaSource.isTypeSupported(CODECS[i])) return CODECS[i]; } catch (e) {}
    return '';
  }
  function wantVideo() { try { return localStorage.getItem('tvbrowser.mode') === 'video'; } catch (e) { return false; } } // pe TV-ul real MSE nu a redat fluxul: implicit imagini
  function startVideo() {
    var codec = videoCodec();
    if (!codec) { vlog('fara MSE/H.264: raman pe imagini'); return false; }
    vmode = true; $('view').className = 'video';
    var ms = new MediaSource(), st = { ms: ms, q: [], sb: null, reader: null, dead: false, t0: Date.now(), lastT: -1, lastProg: Date.now(), dec0: 0 };
    vs = st;
    vid.src = URL.createObjectURL(ms);
    ms.addEventListener('sourceopen', function () {
      if (st.dead) return;
      try { st.sb = ms.addSourceBuffer(codec); } catch (e) { return videoFail('addSourceBuffer: ' + e); }
      st.sb.addEventListener('updateend', feed);
      st.sb.addEventListener('error', function () { videoFail('SourceBuffer'); });
      fetch(BASE + '/video?c=' + cid, (!BASE || qa) ? { mode: 'cors', headers: { 'X-TV': '1' } } : { mode: 'cors' }).then(function (r) {
        if (!r.ok || !r.body) return videoFail('raspuns ' + r.status);
        st.reader = r.body.getReader();
        (function pump() {
          st.reader.read().then(function (x) {
            if (st.dead) return;
            if (x.done) return videoFail('flux terminat');
            st.q.push(x.value); feed(); pump();
          }, function (e) { videoFail('citire: ' + e); });
        })();
      }, function (e) { videoFail('fetch: ' + e); });
    });
    function feed() {
      var sb = st.sb; if (st.dead || !sb || sb.updating || !st.q.length) return;
      var n = 0, i; for (i = 0; i < st.q.length; i++) n += st.q[i].length;
      var buf = new Uint8Array(n), o = 0; for (i = 0; i < st.q.length; i++) { buf.set(st.q[i], o); o += st.q[i].length; }
      st.q = [];
      try { sb.appendBuffer(buf); } catch (e) { if (e.name === 'QuotaExceededError') trim(true); else videoFail('append: ' + e); }
    }
    function trim(force) {
      var sb = st.sb; if (!sb || sb.updating) return;
      var t = vid.currentTime; if (force || t > 20) try { sb.remove(0, Math.max(0, t - 8)); } catch (e) {}
    }
    st.trim = trim; st.feed = feed;
    vid.play && vid.play();
    return true;
  }
  function videoFail(why) {
    if (!vs || vs.dead) return;
    vlog('video oprit: ' + why);
    vs.dead = true; try { vs.reader && vs.reader.cancel(); } catch (e) {}
    try { vid.removeAttribute('src'); vid.load(); } catch (e) {}
    vs = null; vmode = false; $('view').className = '';
    videoFails++;
    if (why === 'redarea nu avanseaza') { try { localStorage.setItem('tvbrowser.mode', 'img'); } catch (e) {} } // nu mai incercam la fiecare pornire
    if (videoFails < 2 && wantVideo()) setTimeout(function () { if (!vmode && wantVideo() && !startVideo()) nextFrame(); }, 2000);
    else { toast('Mod video indisponibil, folosesc imagini'); nextFrame(); }
  }
  var videoFails = 0;
  function vlog(s) { cmd({ t: 'tvstat', s: s }); }
  // tinem redarea la marginea "live": intarziere minima, iar memoria TV-ului nu creste
  setInterval(function () {
    var st = vs; if (!st || st.dead || !st.sb) return;
    var b = vid.buffered, now = Date.now();
    if (b.length) {
      var end = b.end(b.length - 1);
      if (end - vid.currentTime > 0.3 || vid.currentTime < b.start(b.length - 1)) vid.currentTime = Math.max(b.start(b.length - 1), end - 0.04);
      if (vid.paused) try { vid.play(); } catch (e) {}
    }
    if (vid.currentTime !== st.lastT) { st.lastT = vid.currentTime; st.lastProg = now; }
    else if (now - st.lastProg > 4000) videoFail('redarea nu avanseaza');
    if (now - (st.trimAt || 0) > 10000) { st.trimAt = now; st.trim(false); }
  }, 250);
  function videoFps() { var d = vid.webkitDecodedFrameCount || 0, r = d - (vs ? vs.dec0 : 0); if (vs) vs.dec0 = d; return r; }
  function setImageMode(img) {
    try { localStorage.setItem('tvbrowser.mode', img ? 'img' : 'video'); } catch (e) {}
    videoFails = 0;
    if (img && vmode) { vs.dead = true; try { vs.reader && vs.reader.cancel(); } catch (e) {} try { vid.removeAttribute('src'); vid.load(); } catch (e) {} vs = null; vmode = false; $('view').className = ''; nextFrame(); }
    else if (!img && !vmode) startVideo();
  }
  setInterval(function () { fps = vmode ? videoFps() / 2 : frames / 2; frames = 0; if ($('stats').style.display === 'block') showStats(); }, 2000);

  setInterval(function () {
    if (Date.now() - lastInput > 20000) return;
    var lag = 0; try { var b = vid.buffered; if (vmode && b.length) lag = b.end(b.length - 1) - vid.currentTime; } catch (e) {}
    cmd({ t: 'tvstat', s: (vmode ? 'video' : 'imagini') + ' ' + fps.toFixed(1) + ' cadre/s, comanda ' + rtt + ' ms' + (vmode ? ', intarziere ' + Math.round(lag * 1000) + ' ms, pierdute ' + (vid.webkitDroppedFrameCount || 0) : '') + ', coada ' + queue.length });
  }, 15000);

  // ---------- starea browserului ----------
  var ST = { tabs: [], bm: [], url: '', zoom: 1.25, quality: 'rapid' }, stFails = 0, offT = null;
  function online(on) {
    if (on) { stFails = 0; clearTimeout(offT); offT = null; $('off').style.display = 'none'; }
    else if (!offT) offT = setTimeout(function () { $('off').style.display = 'block'; }, 2500);
  }
  function pollState() {
    xhr('GET', BASE + '/state?v=' + (ST.v || 0) + '&r=' + Date.now(), null, function (err, j) {
      if (err || !j) { stFails++; online(false); return setTimeout(pollState, 2000); }
      online(true); ST = j; render(); pollState();
    }, 40000);
  }
  function host(u) { var m = /^https?:\/\/([^\/?#]+)/.exec(u || ''); return m ? m[1] : ''; }
  function render() {
    var h = '', n = ST.tabs.length, tw = Math.max(90, Math.min(240, Math.floor((W - 60) / Math.max(1, n))));
    for (var i = 0; i < n; i++) {
      var t = ST.tabs[i];
      h += '<div class="tab' + (t.id === ST.active ? ' on' : '') + '" data-a="tab:' + t.id + '" style="width:' + tw + 'px">' + (t.loading ? '<span class="ld"></span>' : '') + esc(t.title || 'Filă nouă') +
        '<div class="x" data-a="close:' + t.id + '">' + svg(P.close) + '</div></div>';
    }
    if (n < (ST.max || 8)) h += '<div class="plus" data-a="newtab">' + svg(P.add) + '</div>';
    $('tabs').innerHTML = h;
    var u = ST.url || '';
    if (!u) $('url').innerHTML = '<span>Caută pe web sau introdu o adresă</span>';
    else {
      var m = /^(https?:\/\/)([^\/?#]+)(.*)$/.exec(u);
      $('url').innerHTML = m ? (m[1] === 'http://' ? '<span>Nesecurizat | </span>' : '') + '<b>' + esc(m[2].replace(/^www\./, '')) + '</b>' + esc(m[3].length > 1 ? m[3] : '') : esc(u);
    }
    $('lk').innerHTML = svg(/^https:/.test(u) ? P.lock : P.search);
    $('starPath').setAttribute('d', ST.star ? P.star : P.starO); $('star').className = ST.star ? 'on' : '';
    $('star').style.display = u ? 'block' : 'none';
    $('relPath').setAttribute('d', ST.loading ? P.close : P.reload);
    $('bBack').className = 'b' + (ST.back ? '' : ' dis'); $('bFwd').className = 'b' + (ST.fwd ? '' : ' dis');
    $('zoom').textContent = Math.round(ST.zoom * 100) + '%';
    var pr = $('prog');
    if (ST.loading) { pr.style.display = 'block'; if (!pr.offsetWidth || pr.style.width === '100%') pr.style.width = '15%'; setTimeout(function () { if (ST.loading) pr.style.width = '70%'; }, 50); }
    else { pr.style.width = '100%'; setTimeout(function () { if (!ST.loading) { pr.style.display = 'none'; pr.style.width = '0'; } }, 450); }
    if (mode === 'panel' && panel.refresh) panel.refresh();
  }

  // ---------- mesaje ----------
  function toast(s, ms) { $('tmsg').textContent = s; $('toast').style.display = 'block'; clearTimeout(toast.t); toast.t = setTimeout(function () { $('toast').style.display = 'none'; }, ms || 2500); }
  function showStats() { $('stats').style.display = 'block'; $('stats').textContent = fps.toFixed(1) + ' cadre/s · comandă ' + rtt + ' ms · ' + Math.round(ST.zoom * 100) + '% · ' + (ST.quality === 'clar' ? 'Clar' : 'Rapid') + (vmode ? ' · video' : ' · imagini'); }

  // ---------- cursor ----------
  var cx = 640, cy = 360, cur = $('cur'), ckind = 'a', sy = 0, my = 0, hoverEl = null;
  function drawCursor() {
    var t = 'translate(' + Math.round(cx) + 'px,' + Math.round(cy) + 'px)', tr = 'transform ' + smooth + 'ms linear';
    cur.style.transition = tr; cur.style.webkitTransition = '-webkit-' + tr;
    cur.style.transform = cur.style.webkitTransform = t;
  }
  function setKind(k) { if (k && k !== ckind) { ckind = k; cur.className = k === 'h' ? 'h' : k === 't' ? 't' : ''; } }
  function inView() { return cy >= TOP; }
  function rel() { return { x: cx / W, y: (cy - TOP) / VH }; }
  function uiTarget() {
    var el = document.elementFromPoint(cx * K, cy * K);
    while (el && el !== document.body && !el.getAttribute('data-a')) el = el.parentNode;
    return el && el.getAttribute && el.getAttribute('data-a') ? el : null;
  }
  var lastSent = 0, moveT = null;
  function sendMove() {
    if (!inView() || mode !== 'cursor') return;
    var now = Date.now();
    if (now - lastSent < 90) { if (!moveT) moveT = setTimeout(function () { moveT = null; sendMove(); }, 95 - (now - lastSent)); return; }
    lastSent = now; var p = rel();
    cmd({ t: 'move', x: p.x, y: p.y }, function (e, j) { if (j.c && inView()) setKind(j.c); if (j.sy != null) { sy = j.sy; my = j.my; } });
  }
  function afterMove() {
    drawCursor();
    if (inView()) { if (hoverEl) { hoverEl.className = hoverEl.className.replace(/ ?hov/g, ''); hoverEl = null; } sendMove(); }
    else {
      setKind('a'); var el = uiTarget();
      if (el !== hoverEl) { if (hoverEl) hoverEl.className = hoverEl.className.replace(/ ?hov/g, ''); hoverEl = el; if (el) el.className += ' hov'; }
      if (el && el.getAttribute('data-a') !== 'omni') setKind('h');
    }
  }
  // miscare: o apasare scurta = pas mic; tinut apasat = alunecare cu accelerare
  // Miscarea urmeaza STRICT apasarile primite: fiecare keydown (inclusiv repetarile cand tii apasat) = un pas.
  // Pasul creste cu durata seriei (accelerare); keyup e ignorat, deci nu exista alunecare sau revenire dupa eliberare.
  // Netezirea o face o tranzitie CSS scurta pe cursor, egala cu intervalul dintre repetari.
  var run = null, repGap = 120, lastScroll = 0, upSeen = true;
  // tinut apasat = repetare automata: e.repeat, sau niciun keyup de la apasarea anterioara, sau interval foarte scurt.
  // Apasari repetate (cu keyup intre ele) = pasi mici de 16 px, fara accelerare.
  function startMove(dx, dy, e) {
    var now = Date.now(), g = run ? now - run.last : 1e9, rep = !!(e && e.repeat);
    var hold = run && run.dx === dx && run.dy === dy && g < 450 && (rep || !upSeen || g < 140);
    upSeen = false;
    if (hold) {
      if (g > 15) repGap = repGap * 0.7 + g * 0.3;
      run.last = now; run.n++; if (rep) run.r++;
    } else {
      if (run && run.n > 2) cmd({ t: 'keylog', k: 'serie', m: run.n + 'x/' + run.r + 'r ' + Math.round(repGap) + 'ms', h: true });
      run = { dx: dx, dy: dy, t0: now, last: now, n: 0, r: 0, scrolled: false, fromView: inView(), atTop: cy <= TOP + 3 };
    }
    var secs = (now - run.t0) / 1000, speed = run.n === 0 ? 0 : 300 + 1400 * Math.min(Math.max(0, secs - 0.2), 1.1);
    var px = run.n === 0 ? 16 : Math.max(16, speed * Math.min(Math.max(repGap, 40), 250) / 1000);
    smooth = run.n === 0 ? 70 : Math.round(Math.min(Math.max(repGap, 40), 250));
    step(dx * px, dy * px, run.n === 0, speed || 300);
  }
  function stopMove() { upSeen = true; }
  var smooth = 70;
  function step(ddx, ddy, first, v) {
    var nx = cx + ddx, ny = cy + ddy, now = Date.now();
    // margini: deruleaza pagina in loc sa iesim din ea
    if (mode === 'cursor' && cy >= TOP) {
      var p = rel(), amt = Math.max(70, Math.min(600, (v || 400) * 0.5));
      if (ddy > 0 && ny > H - 4) { ny = H - 4; if (now - lastScroll > 110) { lastScroll = now; scrollBy(0, first ? 120 : amt); } }
      // apasare pornita chiar de pe marginea de sus: intra in bara (adresa, file, butoane)
      if (ddy < 0 && ny < TOP + 2 && run && run.fromView && !run.atTop) {
        if (sy > 0) { ny = TOP + 2; run.scrolled = true; if (now - lastScroll > 110) { lastScroll = now; scrollBy(0, -(first ? 120 : amt)); } }
        else if (run.scrolled) ny = TOP + 2; // a derulat pana sus in aceasta apasare: nu intra in bara
      }
      if (ddx > 0 && nx > W - 4 && now - lastScroll > 110) { lastScroll = now; scrollBy(first ? 100 : amt, 0); }
      if (ddx < 0 && nx < 2 && now - lastScroll > 110) { lastScroll = now; scrollBy(-(first ? 100 : amt), 0); }
    }
    cx = Math.max(2, Math.min(W - 4, nx)); cy = Math.max(2, Math.min(H - 4, ny));
    afterMove();
  }
  function scrollBy(dx, dy, page) {
    var p = rel();
    cmd({ t: 'scroll', x: p.x, y: Math.max(0.02, Math.min(0.98, p.y)), dx: dx, dy: dy, page: page || 0 }, function (e, j) { if (j.sy != null) { sy = j.sy; my = j.my; } if (j.c) setKind(j.c); });
  }
  function click() {
    cur.className += ' clk'; setTimeout(function () { cur.className = cur.className.replace(/ ?clk/g, ''); }, 180);
    if (!inView()) { var el = uiTarget(); if (el) uiAct(el.getAttribute('data-a')); return; }
    var p = rel();
    cmd({ t: 'click', x: p.x, y: p.y }, function (e, j) { if (j.edit) openOsk('page', j.edit); });
  }
  function uiAct(a) {
    if (a === 'back') cmd({ t: 'back' });
    else if (a === 'fwd') cmd({ t: 'fwd' });
    else if (a === 'reload') cmd({ t: ST.loading ? 'stop' : 'reload' });
    else if (a === 'omni') openOsk('url', { v: ST.url });
    else if (a === 'star') cmd({ t: 'star' }, function (e, j) { toast(j.star ? 'Adăugat la favorite' : 'Eliminat din favorite'); });
    else if (a === 'menu') openMenu();
    else if (a === 'zoomui') openMenu(2);
    else if (a === 'home') cmd({ t: 'nav', u: '' });
    else if (a === 'newtab') cmd({ t: 'newtab' });
    else if (a.indexOf('tab:') === 0) cmd({ t: 'tab', id: a.slice(4) });
    else if (a.indexOf('close:') === 0) cmd({ t: 'close', id: a.slice(6) });
  }

  // ---------- tastatura pe ecran ----------
  var oskMode = '', buf = '', oskPw = false, oskMl = false, kset = 'abc', shift = false, kr = 1, kc = 0, keyRows = [];
  var SETS = {
    abc: ['1234567890', 'qwertyuiop', 'asdfghjkl@', 'zxcvbnm.-_'],
    sym: ['1234567890', '!?,:;\'"()&', '#%+=*/\\$€~', '<>[]{}|^`·'],
    ro: ['1234567890', 'ăâîșțĂÂÎȘȚ', '.,?!:;-_@/', 'qwxyz\'"()&']
  };
  function specials() {
    return [
      { l: '⇧', a: 'shift', w: 86 }, { l: kset === 'sym' ? 'abc' : '?123', a: 'sym', w: 92 }, { l: kset === 'ro' ? 'abc' : 'ăîș', a: 'ro', w: 86 },
      { l: 'Spațiu', a: 'space', w: 250 }, { l: '⌫', a: 'bs', w: 92 },
      { l: oskMode === 'url' ? '.com' : '.ro', a: oskMode === 'url' ? 'ins:.com' : 'ins:.ro', w: 80 }, { l: 'www.', a: 'ins:www.', w: 80 },
      { l: oskMode === 'url' ? 'Mergi ⏎' : oskMl ? 'Rând nou' : 'Enter ⏎', a: 'enter', w: 120 }, { l: 'Gata', a: 'done', w: 90 }
    ];
  }
  function buildKeys() {
    var rows = SETS[kset], out = [], i, j;
    for (i = 0; i < rows.length; i++) {
      var r = [];
      for (j = 0; j < rows[i].length; j++) { var ch = rows[i].charAt(j); r.push({ l: shift ? ch.toUpperCase() : ch, a: 'ch' }); }
      out.push(r);
    }
    out.push(specials());
    keyRows = out;
    if (kr >= keyRows.length) kr = keyRows.length - 1;
    if (kc >= keyRows[kr].length) kc = keyRows[kr].length - 1;
    var h = '';
    for (i = 0; i < keyRows.length; i++) {
      h += '<div class="kr">';
      for (j = 0; j < keyRows[i].length; j++) {
        var k = keyRows[i][j];
        h += '<div class="k' + (k.a !== 'ch' ? ' sp' : '') + (i === kr && j === kc ? ' on' : '') + (k.a === 'shift' && shift ? ' on' : '') + '" id="k' + i + '_' + j + '"' + (k.w ? ' style="width:' + k.w + 'px"' : '') + '>' + esc(k.l) + '</div>';
      }
      h += '</div>';
    }
    $('keys').innerHTML = h;
  }
  function paintField() {
    var shown = oskPw ? new Array(buf.length + 1).join('•') : buf;
    if (shown.length > 70) shown = '…' + shown.slice(-70);
    $('ofield').innerHTML = (buf ? esc(shown) : '<span class="ph">' + esc(oskPh || '') + '</span>') + '<span class="cr"></span>';
  }
  var oskPh = '';
  function openOsk(m, ed) {
    closePanel(); mode = 'osk'; oskMode = m; buf = (ed && ed.v) || ''; oskPw = ed && ed.t === 'password'; oskMl = !!(ed && ed.ml);
    oskPh = m === 'url' ? 'Caută pe web sau introdu o adresă' : (ed && ed.ph) || 'Scrie text';
    $('olabel').textContent = m === 'url' ? 'Adresă / căutare' : 'Text în pagină';
    kset = 'abc'; shift = false; kr = 1; kc = 0; buildKeys(); paintField();
    $('osk').style.display = 'block'; cur.style.display = 'none';
  }
  function closeOsk() { $('osk').style.display = 'none'; cur.style.display = 'block'; mode = 'cursor'; }
  function typeText(s) {
    buf += s; paintField();
    if (oskMode === 'page') cmd({ t: 'text', s: s });
    if (shift && kset === 'abc') { shift = false; buildKeys(); }
  }
  function oskPress(k) {
    if (k.a === 'ch') typeText(k.l);
    else if (k.a.indexOf('ins:') === 0) typeText(k.a.slice(4));
    else if (k.a === 'space') typeText(' ');
    else if (k.a === 'bs') { if (buf) { buf = buf.slice(0, -1); paintField(); if (oskMode === 'page') cmd({ t: 'key', k: 'Backspace' }); } }
    else if (k.a === 'shift') { shift = !shift; buildKeys(); }
    else if (k.a === 'sym' || k.a === 'ro') { kset = kset === k.a ? 'abc' : k.a; buildKeys(); }
    else if (k.a === 'enter') {
      if (oskMode === 'url') { cmd({ t: 'nav', u: buf }); closeOsk(); }
      else if (oskMl) { buf += '\n'; cmd({ t: 'key', k: 'Enter' }); paintField(); }
      else { cmd({ t: 'key', k: 'Enter' }); closeOsk(); }
    } else if (k.a === 'done') closeOsk();
  }
  function oskMove(dx, dy) {
    var el = $('k' + kr + '_' + kc), mid = el ? el.offsetLeft + el.offsetWidth / 2 : 0;
    if (dx) kc = (kc + dx + keyRows[kr].length) % keyRows[kr].length;
    if (dy) {
      kr = (kr + dy + keyRows.length) % keyRows.length;
      var best = 0, bd = 1e9;
      for (var j = 0; j < keyRows[kr].length; j++) {
        var e2 = $('k' + kr + '_' + j); if (!e2) continue;
        var d = Math.abs(e2.offsetLeft + e2.offsetWidth / 2 - mid); if (d < bd) { bd = d; best = j; }
      }
      kc = best;
    }
    buildKeys();
  }

  // ---------- panouri (meniu, file, favorite) ----------
  var panel = { items: [], sel: 0, del: false, refresh: null };
  function showPanel(title, items, sel) {
    mode = 'panel'; panel.items = items; panel.sel = Math.max(0, Math.min(items.length - 1, sel || 0)); panel.del = false;
    var h = '<div class="pt">' + esc(title) + '</div>';
    for (var i = 0; i < items.length; i++) {
      var it = items[i];
      h += '<div class="pi' + (i === panel.sel ? ' on' + (panel.del ? ' ondel' : '') : '') + '">' + esc(it.l) + (it.sub ? '<span class="sub">' + esc(it.sub) + '</span>' : '') +
        (it.val ? '<span class="val">' + esc(it.val) + '</span>' : '') + (it.del ? '<div class="del' + (i === panel.sel && panel.del ? ' on' : '') + '">' + svg(P.close) + '</div>' : '') + '</div>';
    }
    var p = $('panel'); p.innerHTML = h; p.style.display = 'block';
    panel.title = title;
  }
  function markDel() { var rows = $('panel').querySelectorAll('.pi'), r = rows[panel.sel]; if (!r) return; r.className = 'pi on' + (panel.del ? ' ondel' : ''); var d = r.querySelector('.del'); if (d) d.className = 'del' + (panel.del ? ' on' : ''); }
  function closePanel() { $('panel').style.display = 'none'; panel.refresh = null; panel.build = null; if (mode === 'panel') mode = 'cursor'; }
  function openPanel(title, build, sel) {
    panel.build = function (s) { panel.items = build(); panel.title = title; };
    panel.build(); showPanel(title, panel.items, sel);
    panel.refresh = function () { var s = panel.sel; panel.items = build(); showPanel(title, panel.items, s); };
  }
  function openMenu(sel) {
    openPanel('Meniu', function () {
      return [
        { l: 'Filă nouă', go: function () { cmd({ t: 'newtab' }); } },
        { l: 'Adresă sau căutare', sub: 'roșu', go: function () { openOsk('url', { v: ST.url }); } },
        { l: 'Zoom', val: '◄ ' + Math.round(ST.zoom * 100) + '% ►', lr: function (d) { cmd({ t: 'zoom', d: d }); } },
        { l: 'Calitate imagine', val: '◄ ' + (ST.quality === 'clar' ? 'Clar' : 'Rapid') + ' ►', lr: function () { cmd({ t: 'quality', q: ST.quality === 'clar' ? 'rapid' : 'clar' }); } },
        { l: 'Mod imagine', val: '◄ ' + (vmode ? 'Video fluid' : 'Imagini') + ' ►', lr: function () { setImageMode(vmode); setTimeout(function () { if (panel.refresh) panel.refresh(); }, 300); } },
        { l: 'File deschise', sub: 'verde', go: openTabs },
        { l: 'Favorite', sub: 'galben', go: openFav },
        { l: 'Tastatură pentru câmpul din pagină', go: function () { cmd({ t: 'edit' }, function (e, j) { openOsk('page', j.edit || { v: '' }); }); } },
        { l: 'Pagina de start', go: function () { cmd({ t: 'nav', u: '' }); } },
        { l: 'Statistici pe ecran', val: $('stats').style.display === 'block' ? 'pornit' : 'oprit', go: function () { if ($('stats').style.display === 'block') $('stats').style.display = 'none'; else showStats(); }, keep: true },
        { l: 'Ajutor telecomandă', go: showHelp },
        { l: 'Ieșire la meniul TV', go: exitToMenu }
      ];
    }, sel);
  }
  function openTabs() {
    openPanel('File deschise', function () {
      var out = [];
      for (var i = 0; i < ST.tabs.length; i++) (function (t) {
        out.push({ l: (t.id === ST.active ? '● ' : '') + (t.title || 'Filă nouă'), sub: host(t.url), del: true, go: function () { cmd({ t: 'tab', id: t.id }); }, rm: function () { cmd({ t: 'close', id: t.id }); } });
      })(ST.tabs[i]);
      out.push({ l: '+ Filă nouă', go: function () { cmd({ t: 'newtab' }); } });
      return out;
    }, ST.tabs.length ? Math.max(0, indexOfActive()) : 0);
  }
  function indexOfActive() { for (var i = 0; i < ST.tabs.length; i++) if (ST.tabs[i].id === ST.active) return i; return 0; }
  function openFav() {
    openPanel('Favorite', function () {
      var out = [];
      if (ST.url) out.push({ l: ST.star ? '★ Elimină pagina curentă' : '☆ Adaugă pagina curentă', keep: true, go: function () { cmd({ t: 'star' }); } });
      for (var i = 0; i < ST.bm.length; i++) (function (b) {
        out.push({ l: b.t, sub: host(b.u), del: true, go: function () { cmd({ t: 'nav', u: b.u }); }, rm: function () { cmd({ t: 'bmdel', u: b.u }); } });
      })(ST.bm[i]);
      return out;
    }, ST.url ? 1 : 0);
  }
  function panelKey(k) {
    var it = panel.items[panel.sel];
    if (k === 38 || k === 40) { panel.sel = (panel.sel + (k === 40 ? 1 : -1) + panel.items.length) % panel.items.length; panel.del = false; showPanel(panel.title, panel.items, panel.sel); }
    else if (k === 37 || k === 39) {
      if (it && it.lr) it.lr(k === 39 ? 1 : -1);
      else if (it && it.del) { panel.del = k === 39; markDel(); }
    } else if (k === 13 && it) {
      if (panel.del && it.rm) { it.rm(); panel.del = false; }
      else if (it.go) { if (!it.keep && !it.lr) closePanel(); it.go(); if (it.keep && panel.refresh) panel.refresh(); }
      else if (it.lr) it.lr(1);
    }
  }

  // ---------- ajutor ----------
  function showHelp() {
    closePanel(); mode = 'help';
    $('help').innerHTML = '<h2>Telecomanda în browser</h2><div class="c">◄ ► ▲ ▼ &nbsp;mută cursorul (ține apăsat = mai repede)<br>OK &nbsp;clic<br>cursor la marginea de jos/sus &nbsp;derulează<br>CH+ / CH− sau 2 / 8 &nbsp;pagină sus / jos<br>Back &nbsp;pagina anterioară<br>1 / 3 &nbsp;înapoi / înainte</div>' +
      '<div class="c"><span class="dot" style="background:#e53935"></span>Roșu &nbsp;adresă / căutare<br><span class="dot" style="background:#43a047"></span>Verde &nbsp;file deschise<br><span class="dot" style="background:#fdd835"></span>Galben &nbsp;favorite<br><span class="dot" style="background:#1e88e5"></span>Albastru &nbsp;meniu<br>4 / 6 &nbsp;fila anterioară / următoare<br>7 / 9 &nbsp;zoom − / + &nbsp;·&nbsp; 0 filă nouă &nbsp;·&nbsp; 5 clic</div>' +
      '<div style="margin-top:12px;color:#9aa0a6;font-size:16px">În câmpurile de text apare tastatura: săgeți + OK, cifrele scriu direct, roșu șterge, Back închide. Sunetul paginilor nu se aude (pentru video folosește YouTube din meniul TV).</div>';
    $('help').style.display = 'block';
  }
  function hideHelp() { $('help').style.display = 'none'; mode = 'cursor'; }

  // ---------- taste ----------
  var mode = 'cursor', lastBackAt = 0;
  var DIRS = { 37: [-1, 0], 38: [0, -1], 39: [1, 0], 40: [0, 1] };
  function isBack(k) { return k === 8 || k === 27 || k === 461 || k === 10009; }
  function switchTab(d) { var i = indexOfActive(), n = ST.tabs.length; if (n > 1) cmd({ t: 'tab', id: ST.tabs[(i + d + n) % n].id }); }
  function goBack() {
    if (ST.back) { cmd({ t: 'back' }); return; }
    var now = Date.now();
    if (now - lastBackAt < 2500) exitToMenu(); else { lastBackAt = now; toast('Apasă Back încă o dată pentru meniul TV'); }
  }
  var keyBox = document.createElement('div');
  keyBox.style.cssText = 'position:absolute;right:14px;bottom:8px;font-size:15px;color:#202124;background:rgba(232,234,237,.8);padding:1px 8px;border-radius:4px;z-index:80;display:none';
  root.appendChild(keyBox);
  var lastLogged = 0;
  function showKey(k, h) {
    keyBox.textContent = 'tasta ' + k; keyBox.style.display = 'block';
    clearTimeout(showKey.t); showKey.t = setTimeout(function () { keyBox.style.display = 'none'; }, 3000);
    if (!DIRS[k] || lastLogged !== k) cmd({ t: 'keylog', k: k, m: mode, h: h }); // jurnal pe Acer, ca sa vedem ce trimite telecomanda
    lastLogged = k;
  }
  function onKey(e) {
    lastInput = Date.now();
    var k = e.keyCode, h = onKey2(e);
    if (e.type === 'keydown') showKey(k, h);
  }
  function onKey2(e) {
    var k = e.keyCode, h = true;
    if (mode === 'help') { hideHelp(); }
    else if (mode === 'osk') {
      if (DIRS[k]) oskMove(DIRS[k][0], DIRS[k][1]);
      else if (k === 13) oskPress(keyRows[kr][kc]);
      else if (k >= 48 && k <= 57) typeText(String(k - 48));
      else if (k >= 96 && k <= 105) typeText(String(k - 96));
      else if (k === 403) oskPress({ a: 'bs' });
      else if (k === 406) oskPress({ a: 'enter' });
      else if (isBack(k)) closeOsk();
      else h = false;
    } else if (mode === 'panel') {
      if (isBack(k) || k === 406 && panel.title === 'Meniu' || k === 404 && panel.title === 'File deschise' || k === 405 && panel.title === 'Favorite') closePanel();
      else if (k === 404) { closePanel(); openTabs(); } else if (k === 405) { closePanel(); openFav(); } else if (k === 406) { closePanel(); openMenu(); }
      else panelKey(k);
    } else {
      if (DIRS[k]) startMove(DIRS[k][0], DIRS[k][1], e);
      else if (k === 13 || k === 53 || k === 101) { if (!e.repeat) click(); }
      else if (isBack(k)) goBack();
      else if (k === 33 || k === 427 || k === 50 || k === 98) scrollBy(0, 0, -1);
      else if (k === 34 || k === 428 || k === 56 || k === 104) scrollBy(0, 0, 1);
      else if (k === 403) openOsk('url', { v: ST.url });
      else if (k === 404) openTabs();
      else if (k === 405) openFav();
      else if (k === 406) openMenu();
      else if (k === 49 || k === 97 || k === 412) cmd({ t: 'back' });
      else if (k === 51 || k === 99 || k === 417) cmd({ t: 'fwd' });
      else if (k === 52 || k === 100) switchTab(-1);
      else if (k === 54 || k === 102) switchTab(1);
      else if (k === 55 || k === 103) cmd({ t: 'zoom', d: -1 }, function (er, j) { if (j.zoom) toast('Zoom ' + Math.round(j.zoom * 100) + '%'); });
      else if (k === 57 || k === 105) cmd({ t: 'zoom', d: 1 }, function (er, j) { if (j.zoom) toast('Zoom ' + Math.round(j.zoom * 100) + '%'); });
      else if (k === 48 || k === 96) cmd({ t: 'newtab' });
      else if (k === 415 || k === 19 || k === 463) cmd({ t: 'key', k: ' ' });
      else if (k === 457) showHelp();
      else h = false;
    }
    if (h) { e.preventDefault(); e.stopPropagation(); }
    return h;
  }
  window.addEventListener('keydown', onKey, true);
  window.addEventListener('keyup', function (e) { var d = DIRS[e.keyCode]; if (d && mode === 'cursor') stopMove(d[0], d[1]); }, true);
  // tasta Back a televizorului poate naviga inapoi in istoric: o prindem si ramanem pe pagina
  try { history.replaceState({ b: 1 }, ''); history.pushState({ b: 2 }, ''); window.addEventListener('popstate', function () { history.pushState({ b: 2 }, ''); onKey({ keyCode: 8, preventDefault: function () {}, stopPropagation: function () {} }); }); } catch (e) {}

  // ---------- start ----------
  if (!onAcer && !BASE) { $('off').innerHTML = 'Browserul rapid nu este configurat pe acest televizor.<small>Lipsește adresa serverului de acasă (aceeași ca la Filme).</small>'; $('off').style.display = 'block'; }
  drawCursor(); render(); if (onAcer || BASE) { pollState(); if (!(wantVideo() && startVideo())) nextFrame(); }
  try { if (!localStorage.getItem('tvbrowser.helped')) { localStorage.setItem('tvbrowser.helped', '1'); showHelp(); } else toast('Albastru = meniu · Roșu = adresă', 3500); } catch (e) {}
  window.__tvb = { at: function (x, y) { cx = x; cy = y; afterMove(); }, cmd: cmd, state: function () { return ST; }, cursor: function () { return { x: cx, y: cy, kind: ckind, sy: sy, fps: fps, rtt: rtt }; }, key: function (k, up) { (up ? function (e) { var d = DIRS[e.keyCode]; if (d) stopMove(d[0], d[1]); } : onKey)({ keyCode: k, preventDefault: function () {}, stopPropagation: function () {} }); } };
})();
