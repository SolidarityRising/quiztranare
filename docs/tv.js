// Tv:n är värd: den väljer frågor, rättar och visar allt.
Q.tv = function () {
  var el = Q.el, code = Q.load('kod', null); if (!/^[a-z0-9]{6}$/.test(code || '')) { code = Q.rid(6); Q.save('kod', code); }
  var conf = Q.load('val', null) || { n: 12, cats: Q.CK.slice(), mode: 'flerval' };
  if (!conf.v) { if (conf.cats.length === 6) conf.cats = Q.CK.slice(); conf.v = 2; }
  var ph = 'lobby', players = {}, set = [], i = 0, ans = {}, res = {}, miss = [], ri = 0, rshow = false, score = {}, audio = null, online = false, bi = 0, cur = null, busy = false, started = false, slut = false;
  var base = location.href.split('#')[0], ROOMS = Q.load('rum', ['Ytterdörren', 'Hallen', 'Köket', 'Soffan', 'Badrummet', 'Sängen', 'Fönstret', 'Balkongen']);
  var net = new Q.Net(code, true, got, function (on, idx) { online = on; if (on) { bi = idx; net.locked = true; push(); } if (ph === 'lobby') draw(); });
  Q.debug = { state: function () { return { ph: ph, i: i, set: set, players: players, res: res, miss: miss }; } };

  function active() { return Object.keys(players).filter(function (p) { return Date.now() - players[p].seen < 45000; }); }
  function pub() {
    var o = { t: 'st', ph: ph, i: i, n: set.length, conf: conf, pl: Object.keys(players).map(function (p) { return { id: p, n: players[p].n, s: score[p] || 0, a: !!ans[p], on: Date.now() - players[p].seen < 45000 }; }), known: Object.keys(Q.log).map(function (p) { return { id: p, n: Q.log[p].n }; }), busy: busy, slut: slut };
    if (cur && (ph === 'q' || ph === 'rev')) { o.q = cur.q.id; o.cl = cur.clip; o.o = cur.o; o.mode = cur.mode; }
    if (ph === 'rev') o.res = res; if (ph === 'recall') { o.ri = ri; o.rn = miss.length; o.rs = rshow; } if (ph === 'end') o.miss = miss.length;
    return o;
  }
  function push() { net.send(pub()); }
  setInterval(function () { push(); if (ph === 'lobby') chips(); }, 4000);

  function got(m) {
    var p = m.p; if (!p || !/^[a-z0-9]{8}$/.test(p)) return;
    if (players[p]) players[p].seen = Date.now();
    if (m.t === 'hi') {
      var isNew = !players[p]; players[p] = { n: String(m.n || 'Spelare').slice(0, 20), seen: Date.now() }; Q.addEvents(p, players[p].n, []);
      var a = Q.counts(), b = m.c || {}, diff = false; for (var k in a) if (a[k] !== (b[k] || 0)) diff = true; for (k in b) if (b[k] !== (a[k] || 0)) diff = true;
      if (diff) { net.send({ t: 'want', to: p }); Q.logParts().forEach(function (x) { net.send({ t: 'log', x: x }); }); }
      if (Object.keys(Q.hooks).length) net.send({ t: 'hooks', h: Q.hooks });
      if (isNew && ph === 'lobby') draw(); push();
    } else if (m.t === 'log' && m.x) Q.addEvents(m.x.pid, m.x.n, m.x.e);
    else if (m.t === 'hook' && Q.by[m.q]) { m.h ? Q.hooks[m.q] = String(m.h).slice(0, 240) : delete Q.hooks[m.q]; Q.save('krokar', Q.hooks); net.send({ t: 'hooks', h: Q.hooks }); if (ph === 'rev') draw(); }
    else if (!players[p]) { net.send({ t: 'vem', to: p }); }
    else if (m.t === 'ans' && ph === 'q' && m.i === i && m.q === cur.q.id) { ans[p] = { v: m.v }; tick(); push(); var ac = active(); if (ac.length && ac.every(function (x) { return ans[x]; })) setTimeout(function () { if (ph === 'q' && m.i === i) reveal(); }, 900); }
    else if (m.t === 'self' && ph === 'rev' && m.i === i && res[p]) { res[p].ok = !!m.ok; res[p].self = true; draw(); push(); }
    else if (m.t === 'conf' && ph === 'lobby') { var c = m.c || {}; var cs = Q.CK.filter(function (x) { return (c.cats || []).indexOf(x) >= 0; }); conf = { n: Math.max(5, Math.min(20, +c.n || 12)), cats: cs.length ? cs : Q.CK.slice(), mode: c.mode === 'fritt' ? 'fritt' : 'flerval', ny: !!c.ny, v: 2 }; slut = false; Q.save('val', conf); draw(); push(); }
    else if (m.t === 'cmd' && (m.ph === ph)) cmd(m.c);
  }
  function cmd(c) {
    if (c === 'start' && ph === 'lobby') start(); else if (c === 'next') next(); else if (c === 'play' && audio) play();
    else if (c === 'stats' && ph === 'lobby') { ph = 'stats'; draw(); push(); } else if (c === 'home') { if (audio) audio.pause(); ph = 'lobby'; cur = null; draw(); push(); }
  }
  function next() {
    if (ph === 'q') reveal(); else if (ph === 'rev') { commit(); if (i + 1 < set.length) { i++; ask(); } else { ph = miss.length ? 'palace' : 'end'; draw(); push(); } }
    else if (ph === 'palace') { ph = 'recall'; ri = 0; rshow = false; hear(); push(); }
    else if (ph === 'recall') { if (!rshow) { rshow = true; draw(); } else if (ri + 1 < miss.length) { ri++; rshow = false; hear(); } else { ph = 'end'; if (audio) audio.pause(); draw(); } push(); }
    else if (ph === 'end' || ph === 'stats') { ph = 'lobby'; cur = null; draw(); push(); }
  }
  function hear() { if (miss[ri].tal) { load(miss[ri], Q.clip(miss[ri])); draw(); play(); } else { if (audio) audio.pause(); audio = null; draw(); } }
  function start() {
    var ps = active(); if (!ps.length || busy) return; slut = false;
    var pick = Q.choose(ps, conf.n, conf.cats, 0, conf.ny); if (!pick.length) { slut = true; draw(); push(); return; }
    set = pick; busy = true; draw(); push(); i = 0; miss = []; score = {};
    // Bilderna hämtas i förväg. En bild som inte går att visa byts mot en fråga utan bild.
    Promise.all(set.map(function (q) { return Q.image(q).then(function () { return q; }, function () { return null; }); })).then(function (ok) {
      var used = {}, spare = Q.choose(ps, 80, conf.cats, 0, conf.ny).filter(function (x) { return !(x.img && x.img.w); }); set.forEach(function (q) { used[q.id] = 1; });
      set = ok.map(function (q, k) {
        if (q) return q; var alt = spare.filter(function (x) { return x.c === set[k].c && !used[x.id]; })[0] || spare.filter(function (x) { return !used[x.id]; })[0]; if (!alt) return null; used[alt.id] = 1; return alt;
      }).filter(Boolean); busy = false; if (set.length) ask(); else { draw(); push(); }
    });
  }
  function ask() {
    var q = set[i]; ans = {}; res = {}; rshow = false; if (audio) { audio.pause(); audio = null; }
    cur = { q: q, clip: Q.clip(q), mode: q.m ? 'karta' : conf.mode === 'fritt' && !q.show ? 'fritt' : 'val', o: q.w ? Q.shuffle([q.a].concat(q.w)) : null }; if (q.show) cur.mode = 'val';
    ph = 'q'; load(q, cur.clip);
    draw(); push(); if (audio) play();
  }
  function load(q, clip) { if (audio) audio.pause(); audio = null; var u = Q.sound(q, clip); if (u) { audio = new Audio(u); audio.addEventListener('play', snd); audio.addEventListener('pause', snd); } }
  function snd() { var b = document.querySelector('.ljud'); if (b) b.classList.toggle('spelar', audio && !audio.paused); }
  function play() { audio.currentTime = 0; var p = audio.play(); if (p) p.then(null, function () { var n = document.querySelector('.ljud p'); if (n) n.textContent = 'Tv:n blockerade ljudet. Tryck på "Spela igen" här på tv:n, eller lyssna i mobilen.'; }); }
  function reveal() {
    ph = 'rev'; res = {}; var q = cur.q;
    active().concat(Object.keys(ans)).forEach(function (p) {
      if (res[p] || !players[p]) return; var a = ans[p], r = { v: a ? a.v : null, ok: false };
      if (a) { if (cur.mode === 'karta') { var j = Array.isArray(a.v) ? Q.judgeMap(q.m, a.v) : { ok: false }; r.ok = j.ok; r.km = j.km; } else if (cur.mode === 'fritt') r.ok = Q.match(a.v, q.a, q); else r.ok = a.v === q.a; }
      res[p] = r;
    }); draw(); push();
  }
  function commit() {
    var q = cur.q, t = Date.now(), wrong = false, list = [], c = Q.CK.indexOf(q.c);
    for (var p in res) { var e = [t, q.id, res[p].ok ? 1 : 0, c]; Q.addEvents(p, players[p].n, [e]); list.push({ pid: p, n: players[p].n, e: [e] }); if (res[p].ok) score[p] = (score[p] || 0) + 1; else wrong = true; }
    if (wrong && miss.indexOf(q) < 0) miss.push(q); list.forEach(function (x) { net.send({ t: 'log', x: x }); });
  }

  /* ---------- Vyer ---------- */
  function btn(t, f, c) { return el('button', { class: c || '', on: { click: f } }, t); }
  function qr() { var q = qrcode(0, 'M'); q.addData(base + '#' + code + '-' + bi); q.make(); return el('div', { class: 'qr', html: q.createSvgTag({ cellSize: 8, margin: 16, scalable: true }) }); }
  function chips() {
    var b = document.querySelector('.spelare'); if (!b) return; b.innerHTML = '';
    var a = active(); a.forEach(function (p) { b.appendChild(el('span', { class: ans[p] && ph === 'q' ? 'klar' : '' }, players[p].n + (ph === 'q' && ans[p] ? ' ✓' : ''))); });
    if (!a.length) b.appendChild(el('em', {}, 'Ingen ansluten än'));
  }
  function tick() { chips(); }
  function top() { var c = Q.CATS[cur.q.c]; return el('header', {}, [el('b', {}, c.n), el('span', {}, cur.q.s), el('span', { class: 'nr' }, 'Fråga ' + (i + 1) + ' av ' + set.length)]); }
  function media(q, rev) {
    if (q.m) return new Q.Map({ view: q.m.v, target: rev ? q.m : null, pins: rev ? Object.keys(res).filter(function (p) { return Array.isArray(res[p].v); }).map(function (p) { return { p: res[p].v, c: Q.playerColor(p), n: players[p].n }; }) : [] });
    if (q.show) return new Q.Map({ view: q.show.v, target: q.show });
    if (q.img) { var im = el('img', { class: 'bild' + (q.img.f ? ' flagga' : ''), alt: rev ? q.a : 'Bild till frågan' }); Q.image(q).then(function (u) { im.src = u; }, function () { im.alt = 'Bilden kunde inte hämtas'; }); return im; }
    if (q.au || q.tal) return el('div', { class: 'ljud' + (audio && !audio.paused ? ' spelar' : '') }, [el('div', { class: 'staplar' }, [1, 2, 3, 4, 5, 6, 7].map(function () { return el('i'); })), el('p', {}, rev ? '' : q.tal ? 'Lyssna. Vilket språk är det?' : 'Lyssna. Vem är tonsättaren?'), btn('Spela igen', play), rev && ph === 'rev' ? Q.said(q, cur.clip) : null]);
  }
  function hook(q) { return Q.hooks[q.id] || q.h; }
  function krok(q) {
    var h = hook(q); return el('div', { class: 'krok' }, [el('h2', {}, Q.hooks[q.id] ? 'Er egen minneskrok' : 'Minneskrok'), !Q.hooks[q.id] && q.hw ? el('strong', {}, q.hw) : null, el('p', {}, h || (q.m && q.m.xy ? 'Vad ser platsen ut att ligga på för kroppsdel eller föremål? Hitta på en knasig bild ihop och skriv in den i mobilen.' : 'Vad låter namnet som? Ta det första ni tänker på, gör det till en knasig bild och skriv in den i mobilen.')), h ? el('small', {}, 'Blunda i tre sekunder och se bilden framför er.') : null]);
  }
  function draw() {
    var q = cur && cur.q, col = q ? Q.CATS[q.c].c : '';
    if (ph === 'lobby') {
      Q.show([el('div', { class: 'vanster' }, [el('h1', {}, 'Quiztränaren'), el('p', { class: 'ing' }, 'Skanna koden med mobilen för att vara med.'), el('div', { class: 'spelare' }),
        el('p', { class: 'val' }, conf.n + ' frågor, ' + (conf.mode === 'fritt' ? 'fria svar' : 'flervalsfrågor') + '. ' + (conf.cats.length === Q.CK.length ? 'Alla kategorier.' : conf.cats.map(function (c) { return Q.CATS[c].n; }).join(', ') + '.') + (conf.ny ? ' Bara nya frågor.' : '')), slut ? el('p', { class: 'val' }, 'Ni har fått alla frågor i de valda kategorierna. Välj fler kategorier eller ta bort krysset vid Bara nya frågor.') : null,
        el('div', { class: 'rad' }, [btn(busy ? 'Hämtar bilder …' : 'Starta omgången', function () { unlock(); start(); }, 'stor'), btn('Statistik', function () { cmd('stats'); }, 'svag')])]),
      el('div', { class: 'hoger' }, online ? [qr(), el('p', { class: 'kod' }, ['Kod ', el('b', {}, code)]), el('p', { class: 'adr' }, base.replace(/^https?:\/\//, '').replace(/index\.html|\/$/g, ''))] : el('p', { class: 'vantar' }, net.idx > 2 ? 'Kommer inte åt anslutningsservern. Kontrollera internet, försöker igen …' : 'Ansluter …'))], 'tv lobby'); chips(); return;
    }
    if (ph === 'stats') { Q.show([el('div', { class: 'rubrik' }, [el('h1', {}, 'Er utveckling'), btn('Tillbaka', next)]), Q.stats()], 'tv ljus', '#fffaf0'); return; }
    if (ph === 'q') {
      var md = media(q); Q.show([top(), el('main', { class: md ? 'med' : '' }, [el('div', { class: 'fraga' }, [el('h1', { class: q.q.length > 70 ? 'lang' : '' }, q.q), cur.mode === 'karta' ? el('p', { class: 'ing' }, 'Sätt nålen i mobilen.') : cur.mode === 'fritt' ? el('p', { class: 'ing' }, 'Skriv svaret i mobilen.') : el('ol', { class: 'alt' }, cur.o.map(function (o) { return el('li', {}, o); }))]), md ? el('div', { class: 'media' }, md) : null]), el('footer', {}, [el('div', { class: 'spelare' }), btn('Visa svaret', next, 'svag')])], 'tv fr', col); chips(); return;
    }
    if (ph === 'rev') {
      var m2 = media(q, true); Q.show([top(), el('main', { class: 'med svar' }, [el('div', { class: 'fraga' }, [el('p', { class: 'ing' }, q.q), el('h1', { class: q.a.length > 32 ? 'lang' : '' }, q.a), krok(q), Q.about(q), el('p', { class: 'kalla' }, (q.s2 ? 'Källor: ' : 'Källa: ') + q.src[0] + (q.s2 ? ', ' + q.s2[0] : '') + (q.s3 ? q.s3.map(function (x) { return ', ' + x[0]; }).join('') : ''))]),
        el('div', { class: 'media' }, [m2, el('ul', { class: 'res' + (m2 ? '' : ' ensam') }, Object.keys(res).map(function (p) { var r = res[p]; return el('li', { class: r.ok ? 'ratt' : 'fel' }, [el('b', {}, (r.ok ? '✓ ' : '✗ ') + players[p].n), el('span', {}, r.v == null ? 'inget svar' : cur.mode === 'karta' ? (r.km != null ? (r.km ? r.km + ' km ifrån' : 'mitt i prick') : '') : r.v)]); }))])]), el('footer', {}, [el('span', {}, 'Säg svaret högt innan ni går vidare.'), btn(i + 1 < set.length ? 'Nästa fråga' : 'Till repetitionen', next, 'svag')])], 'tv fr', col); return;
    }
    if (ph === 'palace') {
      Q.show([el('h1', {}, 'Gå genom ert minnespalats'), el('p', { class: 'ing' }, 'Gå i tanken genom hemmet. Ställ bilden till varje fråga som någon missade på sin plats.'), el('ol', { class: 'palats antal' + (miss.length > 6 ? ' tat' : '') }, miss.slice(0, 12).map(function (q, k) { return el('li', { style: 'background:' + Q.CATS[q.c].c }, [el('b', {}, ROOMS[k % ROOMS.length] + (k >= ROOMS.length ? ', en våning upp' : '')), el('strong', {}, q.a), el('span', {}, hook(q) || q.q)]); })), el('footer', {}, [el('span', {}, miss.length + ' att repetera'), btn('Testa minnet', next, 'svag')])], 'tv pal', '#1f2a24'); return;
    }
    if (ph === 'recall') {
      var r = miss[ri], m3 = r.au ? null : r.tal ? media(r, rshow) : media(r, rshow && !!r.m && false) || null; if (r.m) m3 = new Q.Map({ view: r.m.v, target: rshow ? r.m : null });
      Q.show([el('header', {}, [el('b', {}, 'Testa minnet'), el('span', {}, ROOMS[ri % ROOMS.length]), el('span', { class: 'nr' }, (ri + 1) + ' av ' + miss.length)]), el('main', { class: m3 ? 'med' : '' }, [el('div', { class: 'fraga' }, [el('h1', { class: 'lang' }, r.au ? (r.f || '').replace(/^Stycket är /, 'Vem skrev ').replace(/\.$/, '?') : r.q), rshow ? el('div', { class: 'krok' }, [el('h2', {}, r.a), !Q.hooks[r.id] && r.hw ? el('strong', {}, r.hw) : null, el('p', {}, hook(r) || '')]) : el('p', { class: 'ing' }, 'Vilken bild stod här? Säg svaret högt tillsammans.')]), m3 ? el('div', { class: 'media' }, m3) : null]), el('footer', {}, [el('span'), btn(rshow ? 'Nästa' : 'Visa svaret', next, 'svag')])], 'tv fr', Q.CATS[r.c].c); return;
    }
    if (ph === 'end') {
      var ps = Object.keys(players).filter(function (p) { return Q.log[p] && Q.log[p].e.length; }).sort(function (a, b) { return (score[b] || 0) - (score[a] || 0); });
      Q.show([el('h1', {}, 'Bra jobbat!'), el('ol', { class: 'poang' }, ps.map(function (p) { return el('li', {}, [el('span', {}, players[p].n), el('b', {}, (score[p] || 0) + ' av ' + set.length)]); })), el('p', { class: 'ing' }, 'Det ni missade kommer tillbaka om några timmar, och en gång till efter en vecka. Det alla kunde kommer inte tillbaka.'), el('div', { class: 'rad' }, [btn('Till start', next, 'stor'), btn('Statistik', function () { ph = 'stats'; draw(); push(); }, 'svag')])], 'tv slut', '#7a2f4b');
    }
  }
  function unlock() { if (started) return; started = true; try { if (navigator.wakeLock) navigator.wakeLock.request('screen').then(null, function () { }); } catch (e) { } }
  addEventListener('keydown', function (e) { if ((e.key === 'ArrowRight' || e.key === ' ') && ph !== 'lobby' && document.activeElement.tagName !== 'SELECT') { e.preventDefault(); next(); } });
  Q.show(el('div', { class: 'mid' }, el('p', {}, 'Laddar frågorna …')), 'tv');
  Q.loadBank().then(function () { draw(); net.start(0); }, function () { Q.show(el('div', { class: 'mid' }, [el('h1', {}, 'Frågorna gick inte att ladda'), btn('Försök igen', function () { location.reload(); })]), 'tv'); });
};
