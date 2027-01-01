// Mobilen är handkontroll och svarsblock.
Q.phone = function (code, bi) {
  var el = Q.el, me = Q.load('jag', null), st = null, net = null, last = 0, drawn = '', mine = null, tab = null, on = false, joined = false, tries = 0, scan = !!code;
  if (!code) { code = Q.load('sistaKod', null); bi = 0; }
  if (!me) me = { p: Q.rid(8), n: '' };
  function send(o) { o.p = me.p; if (!net || !net.send(o)) note('Ingen kontakt just nu. Försök igen om ett ögonblick.'); }
  function note(t) { var n = document.querySelector('.not'); if (n) n.parentNode.removeChild(n); n = el('div', { class: 'not', role: 'status' }, t); document.body.appendChild(n); setTimeout(function () { if (n.parentNode) n.parentNode.removeChild(n); }, 3500); }
  function hi() { if (me.n) send({ t: 'hi', n: me.n, c: Q.counts() }); }
  function btn(t, f, c, d) { return el('button', { class: c || '', disabled: d, on: { click: f } }, t); }
  function connect(b) {
    if (net) net.close(); on = false; st = null; drawn = ''; last = Date.now();
    net = new Q.Net(code, false, got, function (o, x, t) { on = o; tries = t || 0; if (o) { last = Date.now(); hi(); } draw(); }); net.start(b);
  }
  function got(m) {
    last = Date.now();
    if (m.t === 'st') { var old = st; st = m; if (joined && me.n && !m.pl.some(function (x) { return x.id === me.p; })) hi(); if (!old || old.i !== m.i || old.ph !== m.ph) mine = null; if (m.ph === 'q' || m.ph === 'rev' || m.ph === 'recall') tab = null; Q.save('sistaKod', code); draw(); }
    else if (m.t === 'log' && m.x) { Q.addEvents(m.x.pid, m.x.n, m.x.e); }
    else if (m.t === 'want' && m.to === me.p) Q.logParts().forEach(function (x) { send({ t: 'log', x: x }); });
    else if (m.t === 'hooks') { for (var k in m.h) Q.hooks[k] = m.h[k]; Q.save('krokar', Q.hooks); }
    else if (m.t === 'vem' && m.to === me.p) hi();
  }
  setInterval(function () {
    if (joined && on) net.send({ t: 'liv', p: me.p });
    // Tyst för länge: prova nästa server, tv:n kan ha bytt.
    if (net && on && Date.now() - last > 14000) { last = Date.now(); st = null; drawn = ''; net.hop(); draw(); }
  }, 10000);
  document.addEventListener('visibilitychange', function () { if (!document.hidden && joined) hi(); });

  function draw() {
    var key = JSON.stringify([tab, on, !!st, st && [st.ph, st.i, st.q, st.conf, st.ri, st.rs, st.busy, st.slut, st.miss, st.ph === 'rev' && st.res[me.p], st.ph === 'lobby' && st.pl, !joined && st.known, st.o], mine && mine.sent, joined, joined ? 0 : tries > 2]);
    if (key === drawn) return; if (drawn && document.activeElement && /INPUT|TEXTAREA/.test(document.activeElement.tagName) && !(st && st.ph !== 'lobby' && joined)) { if (!joined && document.activeElement.value) return; }
    drawn = key; var q = st && st.q && Q.by[st.q], col = q ? Q.CATS[q.c].c : '';
    if (tab === 'stats') { Q.show([el('div', { class: 'rubrik' }, [el('h1', {}, 'Er utveckling'), btn('Stäng', function () { tab = null; draw(); }, 'liten')]), Q.stats(), backup()], 'mob ljus', '#fffaf0'); return; }
    if (!code) { return ask4code(); }
    if (!st) { Q.show(el('div', { class: 'mid' }, [el('h1', {}, tries > 2 ? 'Hittar inte tv:n' : 'Ansluter till tv:n …'), el('p', {}, tries > 2 ? 'Kontrollera att mobilen har internet.' : 'Quiztränaren måste vara öppen på tv:n.'), btn('Skriv in en kod', function () { code = null; if (net) net.close(); net = null; drawn = ''; draw(); }, 'svag'), Object.keys(Q.log).length ? btn('Statistik', function () { tab = 'stats'; draw(); }, 'svag') : null]), 'mob'); return; }
    if (!joined) return who();
    if (st.ph === 'lobby') return lobby();
    if (st.ph === 'q' && q) return question(q, col);
    if (st.ph === 'rev' && q) return result(q, col);
    if (st.ph === 'stats') { Q.show(el('div', { class: 'mid' }, [el('h1', {}, 'Statistiken visas på tv:n'), btn('Visa den här också', function () { tab = 'stats'; draw(); }), btn('Tillbaka till start', function () { cmd('next'); }, 'svag')]), 'mob'); return; }
    var T = { palace: ['Minnespalatset', 'Gå genom rummen på tv:n tillsammans.', 'Testa minnet'], recall: ['Testa minnet', 'Säg svaret högt innan ni visar det.', st.rs ? 'Nästa' : 'Visa svaret'], end: ['Omgången är klar', 'Resultatet är sparat.', 'Till start'] }[st.ph] || ['Vänta lite', '', 'Vidare'];
    Q.show(el('div', { class: 'mid' }, [el('h1', {}, T[0]), el('p', {}, T[1]), btn(T[2], function () { cmd('next'); }, 'stor')]), 'mob');
  }
  function cmd(c) { send({ t: 'cmd', c: c, ph: st.ph }); }
  function ask4code() {
    var inp = el('input', { id: 'kod', maxlength: 6, autocapitalize: 'none', autocomplete: 'off', spellcheck: 'false', 'aria-label': 'Kod', placeholder: 'sex tecken' });
    var go = function (e) { e.preventDefault(); var v = inp.value.toLowerCase().trim(); if (!/^[a-z0-9]{6}$/.test(v)) return note('Koden har sex tecken och står på tv:n.'); code = v; inp.blur(); connect(0); draw(); };
    Q.show(el('form', { class: 'mid', on: { submit: go } }, [el('h1', {}, 'Quiztränaren'), el('p', {}, 'Öppna sidan på tv:n och skanna QR-koden, eller skriv koden här.'), inp, el('button', { class: 'stor' }, 'Anslut'), btn('Det här är skärmen som ska visa quizet', function (e) { e.preventDefault(); location.hash = 'tv'; }, 'svag'), Object.keys(Q.log).length ? btn('Statistik', function (e) { e.preventDefault(); tab = 'stats'; draw(); }, 'svag') : null]), 'mob');
  }
  function join(p, n) { me = { p: p, n: n }; joined = true; Q.save('jag', me); hi(); draw(); }
  function who() {
    if (me.n && Q.load('jag', null)) { joined = true; hi(); return draw(); }
    var inp = el('input', { id: 'namn', maxlength: 20, placeholder: 'Ditt namn', 'aria-label': 'Ditt namn', autocomplete: 'given-name' }), taken = {}; st.pl.forEach(function (x) { if (x.on) taken[x.id] = 1; });
    var kn = st.known.filter(function (x) { return x.id !== me.p && !taken[x.id]; });
    Q.show(el('form', { class: 'mid', on: { submit: function (e) { e.preventDefault(); var v = inp.value.trim(); if (v) { inp.blur(); join(me.p, v); } } } }, [el('h1', {}, 'Vem är du?')].concat(kn.map(function (x) { return btn(x.n, function (e) { e.preventDefault(); join(x.id, x.n); }, 'svag'); }), [kn.length ? el('p', {}, 'Eller ny spelare:') : null, inp, el('button', { class: 'stor' }, 'Gå med')])), 'mob');
  }
  function lobby() {
    var c = st.conf, set = function (k, v) { var n = { n: c.n, cats: c.cats, mode: c.mode, ny: c.ny }; n[k] = v; send({ t: 'conf', c: n }); };
    var ch = function (l, v, k) { return btn(l, function () { set(k, v); }, 'liten' + (c[k] === v ? ' vald' : '')); };
    Q.show([el('div', { class: 'rubrik' }, [el('h1', {}, 'Hej ' + me.n), btn('Byt', function () { me = { p: Q.rid(8), n: '' }; try { localStorage.removeItem('qt.jag'); } catch (e) { } joined = false; draw(); }, 'liten')]), el('p', {}, 'Med nu: ' + st.pl.filter(function (x) { return x.on; }).map(function (x) { return x.n; }).join(', ')),
      el('h3', {}, 'Antal frågor'), el('div', { class: 'filter' }, [ch('10', 10, 'n'), ch('12', 12, 'n'), ch('15', 15, 'n')]),
      el('h3', {}, 'Svara'), el('div', { class: 'filter' }, [ch('Med alternativ', 'flerval', 'mode'), ch('Fritt, som på quizet', 'fritt', 'mode')]),
      el('h3', {}, 'Kategorier'), el('div', { class: 'filter' }, Q.CK.map(function (k) { var s = c.cats.indexOf(k) >= 0; return el('button', { class: 'liten kat' + (s ? ' vald' : ''), style: s ? 'background:' + Q.CATS[k].c : '', 'aria-pressed': s ? 'true' : 'false', on: { click: function () { var n = s ? c.cats.filter(function (x) { return x !== k; }) : c.cats.concat(k); if (n.length) set('cats', n); else note('Minst en kategori behövs.'); } } }, Q.CATS[k].n); })),
      el('label', { class: 'kryss' }, [el('input', { type: 'checkbox', id: 'ny', checked: !!c.ny, on: { change: function (e) { set('ny', e.target.checked); } } }), el('span', {}, [el('b', {}, 'Bara nya frågor'), el('small', {}, 'Hoppar även över det ni har missat')])]),
      st.slut ? el('p', { class: 'dom' }, 'Ni har fått alla frågor i de valda kategorierna. Välj fler kategorier eller ta bort krysset.') : null,
      btn(st.busy ? 'Hämtar bilder …' : 'Starta omgången', function () { cmd('start'); }, 'stor', st.busy), btn('Statistik', function () { tab = 'stats'; draw(); }, 'svag'), el('p', { class: 'kalla' }, el('a', { href: 'om.html' }, 'Om appen, minnestekniken och källorna'))], 'mob');
  }
  function answer(v) { mine = { v: v, sent: true }; send({ t: 'ans', i: st.i, q: st.q, v: v }); draw(); }
  function question(q, col) {
    var h = [el('p', { class: 'sm' }, 'Fråga ' + (st.i + 1) + ' av ' + st.n), el('h1', { class: 'fr' }, q.q)];
    if (mine && mine.sent) { h.push(el('p', { class: 'skickat' }, 'Ditt svar är skickat' + (typeof mine.v === 'string' ? ': ' + mine.v : '') + '.'), btn('Ändra', function () { mine = null; draw(); }, 'liten'), btn('Visa svaret nu', function () { cmd('next'); }, 'svag')); return Q.show(h, 'mob', col); }
    if (Q.sound(q)) { var a = el('audio', { controls: true, preload: 'none', src: Q.sound(q, st.cl) }); h.push(btn('Spela igen på tv:n', function () { cmd('play'); }, 'liten'), el('details', {}, [el('summary', {}, 'Inget ljud på tv:n? Lyssna här'), a])); }
    if (st.mode === 'karta') {
      var p = null, ok = btn('Lås nålen', function () { answer(p); }, 'stor', true), mp = new Q.Map({ view: q.m.v, onpick: function (x) { p = x; ok.disabled = false; } });
      h.push(el('div', { class: 'kartram' }, [mp, el('div', { class: 'zoom' }, [el('button', { 'aria-label': 'Zooma in', on: { click: function () { mp.zoom(1.6); } } }, '+'), el('button', { 'aria-label': 'Zooma ut', on: { click: function () { mp.zoom(1 / 1.6); } } }, '−')])]), ok);
    } else if (st.mode === 'fritt') {
      var inp = el('input', { id: 'svar', maxlength: 120, placeholder: 'Ditt svar', 'aria-label': 'Ditt svar', autocomplete: 'off' }); h.push(el('form', { on: { submit: function (e) { e.preventDefault(); if (inp.value.trim()) { inp.blur(); answer(inp.value.trim()); } } } }, [inp, el('button', { class: 'stor' }, 'Skicka'), btn('Vet inte', function (e) { e.preventDefault(); answer('Vet inte'); }, 'svag')]));
    } else st.o.forEach(function (o) { h.push(btn(o, function () { answer(o); }, 'alt')); });
    Q.show(h, 'mob', col);
  }
  function result(q, col) {
    var r = st.res[me.p], h = [el('p', { class: 'sm' }, q.q), el('h1', {}, q.a)];
    if (r) h.push(el('p', { class: 'dom ' + (r.ok ? 'ratt' : 'fel') }, (r.ok ? '✓ Rätt' : '✗ Fel') + (r.km ? ', ' + r.km + ' km ifrån' : typeof r.v === 'string' && !r.ok ? ', du svarade ' + r.v : r.v == null ? ', inget svar' : '')));
    if (r && st.mode === 'fritt') h.push(el('div', { class: 'filter' }, [btn('Jag hade rätt', function () { send({ t: 'self', i: st.i, ok: true }); }, 'liten' + (r.ok ? ' vald' : '')), btn('Jag hade fel', function () { send({ t: 'self', i: st.i, ok: false }); }, 'liten' + (r.ok ? '' : ' vald'))]));
    h.push(btn('Nästa', function () { cmd('next'); }, 'stor'));
    var own = Q.hooks[q.id]; if (own || q.h) h.push(el('div', { class: 'krok' }, [el('h2', {}, own ? 'Er egen minneskrok' : 'Minneskrok'), !own && q.hw ? el('strong', {}, q.hw) : null, el('p', {}, own || q.h)]));
    h.push(Q.about(q)); if (q.tal) { h.push(Q.said(q, st.cl), el('h3', {}, 'Hör alla klippen')); q.tal.forEach(function (c, k) { h.push(el('audio', { controls: true, preload: 'none', src: Q.sound(q, k) })); }); }
    var t = el('textarea', { id: 'krok', rows: 3, maxlength: 240, 'aria-label': 'Egen minneskrok', placeholder: 'Det första du tänker på, gärna knasigt' }); t.value = Q.hooks[q.id] || '';
    h.push(el('details', { open: !q.h && !Q.hooks[q.id] }, [el('summary', {}, 'Skriv en egen minneskrok'), t, btn('Spara kroken', function () { t.blur(); send({ t: 'hook', q: q.id, h: t.value.trim() }); note('Sparat. Den visas nästa gång också.'); }, 'liten')]));
    h.push(el('p', { class: 'kalla' }, ['Källa: ', el('a', { href: q.src[1], target: '_blank', rel: 'noopener' }, q.src[0]), q.s2 ? ' och ' : null, q.s2 ? el('a', { href: q.s2[1], target: '_blank', rel: 'noopener' }, q.s2[0]) : null]));
    if (q.s3 && q.s3.length) h.push(el('p', { class: 'kalla' }, ['Hur språket låter: '].concat(q.s3.reduce(function (o, x, i) { return o.concat(i ? ', ' : [], el('a', { href: x[1], target: '_blank', rel: 'noopener' }, x[0])); }, []))));
    Q.show(h, 'mob', col);
  }
  function backup() {
    var f = el('input', { type: 'file', accept: '.json,application/json', id: 'fil', on: { change: function () { var r = new FileReader(); r.onload = function () { try { var n = Q.importText(r.result); note(n + ' svar lades till.'); hi(); drawn = ''; draw(); } catch (e) { note('Filen är ingen säkerhetskopia från Quiztränaren.'); } }; if (f.files[0]) r.readAsText(f.files[0]); } } });
    return el('details', { class: 'kopia' }, [el('summary', {}, 'Säkerhetskopia'), el('p', {}, 'Statistiken sparas på tv:n och i varje mobil som är med. Ta en kopia ibland för säkerhets skull.'), btn('Ladda ner kopia', function () { var a = el('a', { href: URL.createObjectURL(new Blob([Q.exportText()], { type: 'application/json' })), download: 'quiztranaren.json' }); document.body.appendChild(a); a.click(); a.parentNode.removeChild(a); }, 'liten'), el('label', { for: 'fil' }, 'Läs in en kopia'), f]);
  }
  Q.show(el('div', { class: 'mid' }, el('p', {}, 'Laddar …')), 'mob');
  Q.loadBank().then(function () { if (code) connect(scan ? bi : 0); draw(); }, function () { Q.show(el('div', { class: 'mid' }, [el('h1', {}, 'Frågorna gick inte att ladda'), btn('Försök igen', function () { location.reload(); })]), 'mob'); });
};
