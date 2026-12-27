// Statistiken: samma vy på tv och mobil.
(function () {
  var el = Q.el, COL = ['#1b64be', '#c4551a', '#00806a', '#8a4bb5', '#9a6b00', '#b03060'];
  function svg(t, a, txt) { var e = document.createElementNS('http://www.w3.org/2000/svg', t); for (var k in a) e.setAttribute(k, a[k]); if (txt != null) e.textContent = txt; return e; }
  function sum(ev) { var r = 0; ev.forEach(function (x) { r += x[2] ? 1 : 0; }); return { r: r, f: ev.length - r, p: ev.length ? Math.round(100 * r / ev.length) : null }; }
  function monday(t) { var d = new Date(t); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - (d.getDay() + 6) % 7); return d.getTime(); }
  Q.playerColor = function (pid) { var i = Object.keys(Q.log).sort().indexOf(pid); return COL[Math.max(0, i) % COL.length]; };
  Q.stats = function () {
    var root = el('section', { class: 'stat' }), days = 0, cat = 'alla';
    function render() {
      root.innerHTML = '';
      var ps = Object.keys(Q.log).filter(function (p) { return Q.log[p].e.length; }).sort(), since = days ? Date.now() - days * Q.DAY : 0;
      if (!ps.length) { root.appendChild(el('p', { class: 'tomt' }, 'Här syns er utveckling när ni har spelat klart första omgången.')); return; }
      var ev = {}; ps.forEach(function (p) { ev[p] = Q.log[p].e.filter(function (x) { return x[0] >= since && (cat === 'alla' || Q.CK[x[3]] === cat); }); });
      var f = el('div', { class: 'filter' });
      [[0, 'Hela tiden'], [90, '3 månader'], [30, '30 dagar']].forEach(function (x) { f.appendChild(el('button', { class: 'liten' + (days === x[0] ? ' vald' : ''), 'aria-pressed': days === x[0] ? 'true' : 'false', on: { click: function () { days = x[0]; render(); } } }, x[1])); });
      var s = el('select', { 'aria-label': 'Kategori', on: { change: function () { cat = s.value; render(); } } }, [el('option', { value: 'alla' }, 'Alla kategorier')].concat(Q.CK.map(function (c) { return el('option', { value: c }, Q.CATS[c].n); }))); s.value = cat; f.appendChild(s); root.appendChild(f);
      root.appendChild(el('div', { class: 'siffror' }, ps.map(function (p) {
        var t = sum(ev[p]), m = Q.memory(p), sit = 0; for (var k in m) if (m[k].l >= 3) sit++;
        return el('div', { class: 'siffra' }, [el('span', { class: 'namn' }, [el('i', { style: 'background:' + Q.playerColor(p) }), Q.log[p].n]), el('b', {}, t.p == null ? 'Inga svar' : t.p + ' %'), el('span', {}, t.r + ' rätt, ' + t.f + ' fel'), el('span', {}, sit + ' frågor sitter (minst tre rätt i rad)')]);
      })));
      root.appendChild(el('h3', {}, 'Andel rätt per vecka')); root.appendChild(line(ps, ev));
      root.appendChild(el('h3', {}, 'Rätt och fel per kategori'));
      var tb = el('table', {}, [el('thead', {}, el('tr', {}, [el('th', {}, 'Kategori'), el('th', {}, 'Spelare'), el('th', {}, 'Rätt'), el('th', {}, 'Fel'), el('th', { class: 'bred' }, 'Andel rätt')]))]), b = el('tbody'); tb.appendChild(b);
      Q.CK.forEach(function (c, ci) {
        if (cat !== 'alla' && cat !== c) return;
        ps.forEach(function (p, i) {
          var t = sum(ev[p].filter(function (x) { return x[3] === ci; }));
          b.appendChild(el('tr', { class: i ? '' : 'ny' }, [el('td', { class: 'k' }, i ? '' : Q.CATS[c].n), el('td', {}, Q.log[p].n), el('td', {}, t.r), el('td', {}, t.f), el('td', {}, t.p == null ? '–' : el('div', { class: 'stapel', title: Q.log[p].n + ': ' + t.p + ' % rätt' }, [el('span', { style: 'width:' + t.p * .75 + '%;background:' + Q.playerColor(p) }), el('em', {}, t.p + ' %')]))]));
        });
      }); root.appendChild(tb);
    }
    function line(ps, ev) {
      var sm = window.innerWidth < 600, W = sm ? 420 : 900, H = 260, L = 58, B = 34, box = el('div', { class: 'graf' }), g = svg('svg', { viewBox: '0 0 ' + W + ' ' + H, role: 'img', 'aria-label': 'Andel rätt per vecka för varje spelare' }), wk = {}, ser = {};
      ps.forEach(function (p) { ser[p] = {}; ev[p].forEach(function (x) { var w = monday(x[0]); wk[w] = 1; var s = ser[p][w] || (ser[p][w] = [0, 0]); s[1]++; if (x[2]) s[0]++; }); });
      var ws = Object.keys(wk).map(Number).sort(function (a, b) { return a - b; }); if (!ws.length) return el('p', { class: 'tomt' }, 'Inga svar i det här urvalet.');
      var a = ws[0], z = ws[ws.length - 1], X = function (t) { return z === a ? (L + W - 100) / 2 : L + 12 + (t - a) / (z - a) * (W - L - 130); }, Y = function (v) { return 12 + (1 - v) * (H - B - 20); };
      [0, .25, .5, .75, 1].forEach(function (v) { g.appendChild(svg('line', { x1: L, x2: W - 100, y1: Y(v), y2: Y(v), class: 'rut' })); g.appendChild(svg('text', { x: L - 8, y: Y(v) + 5, 'text-anchor': 'end' }, v * 100 + ' %')); });
      var step = Math.ceil(ws.length / (sm ? 4 : 6)); ws.forEach(function (w, i) { if (i % step === 0) { var d = new Date(w); g.appendChild(svg('text', { x: X(w), y: H - 8, 'text-anchor': 'middle' }, d.getDate() + '/' + (d.getMonth() + 1))); } });
      var ends = [];
      ps.forEach(function (p) {
        var pt = ws.filter(function (w) { return ser[p][w]; }).map(function (w) { var s = ser[p][w]; return [X(w), Y(s[0] / s[1]), w, s]; }), c = Q.playerColor(p); if (!pt.length) return;
        g.appendChild(svg('polyline', { points: pt.map(function (q) { return q[0] + ',' + q[1]; }).join(' '), fill: 'none', stroke: c, 'stroke-width': 2.5, 'stroke-linejoin': 'round' }));
        pt.forEach(function (q) { var o = svg('circle', { cx: q[0], cy: q[1], r: 5, fill: c, stroke: '#fffaf0', 'stroke-width': 2 }), hit = svg('circle', { cx: q[0], cy: q[1], r: 16, fill: 'transparent' }), d = new Date(q[2]); hit.appendChild(svg('title', {}, Q.log[p].n + ', veckan från ' + d.getDate() + '/' + (d.getMonth() + 1) + ': ' + q[3][0] + ' av ' + q[3][1] + ' rätt')); g.appendChild(o); g.appendChild(hit); });
        ends.push({ y: pt[pt.length - 1][1], x: pt[pt.length - 1][0], n: Q.log[p].n });
      });
      ends.sort(function (a, b) { return a.y - b.y; }); ends.forEach(function (e, i) { if (i && e.y - ends[i - 1].y < 20) e.y = ends[i - 1].y + 20; g.appendChild(svg('text', { x: e.x + 12, y: Math.min(e.y + 5, H - B), class: 'slut' }, e.n)); });
      box.appendChild(g); return box;
    }
    render(); return root;
  };
  Q.exportText = function () { return JSON.stringify({ quiztranaren: 1, log: Q.log, krokar: Q.hooks }); };
  Q.importText = function (t) { var d = JSON.parse(t); if (!d || !d.quiztranaren) throw Error('fel fil'); var n = 0; for (var p in d.log) n += Q.addEvents(p, String(d.log[p].n || 'Spelare'), d.log[p].e); for (var h in d.krokar) if (!Q.hooks[h]) Q.hooks[h] = d.krokar[h]; Q.save('krokar', Q.hooks); return n; };
})();
