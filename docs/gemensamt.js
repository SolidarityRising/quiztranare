// Delat av tv och mobil. Skrivet för äldre tv-webbläsare: inga async-funktioner, ingen ?. eller spread av objekt.
var Q = {};
Q.CATS = {
  religion: { n: 'Religion', c: '#7a2f4b' }, geografi: { n: 'Geografi', c: '#0f5c63' }, samhalle: { n: 'Samhälle', c: '#9a3f1d' },
  kultur: { n: 'Kultur', c: '#5b3a8c' }, aktivism: { n: 'Aktivism', c: '#a8233a' }, sverige: { n: 'Sverige', c: '#1c4f91' }, sprak: { n: 'Språk', c: '#4d5a12' }
};
Q.CK = Object.keys(Q.CATS);
// Gratis publika MQTT-servrar som vidarebefordrar meddelanden. Allt innehåll krypteras med rumskoden innan det skickas.
Q.BROKERS = [{ h: 'broker.emqx.io', p: 8084 }, { h: 'broker.hivemq.com', p: 8884 }, { h: 'test.mosquitto.org', p: 8081 }];
Q.HOUR = 3600e3; Q.DAY = 24 * Q.HOUR;
// Bara det någon har missat kommer tillbaka: efter några timmar och, om det blir rätt, en gång till efter en vecka.
Q.STEPS = [4 * Q.HOUR, 7 * Q.DAY];

Q.el = function (tag, attr, kids) {
  var e = document.createElement(tag); attr = attr || {};
  for (var k in attr) {
    if (attr[k] == null || attr[k] === false) continue;
    if (k === 'on') { for (var ev in attr.on) e.addEventListener(ev, attr.on[ev]); }
    else if (k === 'html') e.innerHTML = attr[k];
    else if (k === 'style') e.style.cssText = attr[k];
    else e.setAttribute(k, attr[k] === true ? '' : attr[k]);
  }
  (Array.isArray(kids) ? kids : kids == null ? [] : [kids]).forEach(function (c) {
    if (c == null || c === false) return; e.appendChild(typeof c === 'object' ? c : document.createTextNode(String(c)));
  });
  return e;
};
Q.show = function (kids, cls, color) {
  var a = document.getElementById('app'); a.className = cls || ''; a.innerHTML = '';
  document.body.style.background = color || '';
  (Array.isArray(kids) ? kids : [kids]).forEach(function (k) { if (k) a.appendChild(k); });
  if (/^tv/.test(cls || '')) Q.fit(a);
};
// Krymper texten stegvis om den inte får plats på tv:n, som inte går att skrolla.
Q.fit = function (a) {
  [].forEach.call(a.querySelectorAll('.fraga,.palats'), function (b) {
    for (var z = .94; z > .5 && b.scrollHeight > b.clientHeight + 2; z -= .06) [].forEach.call(b.children, function (c) { c.style.zoom = z; });
  });
};
Q.load = function (k, d) { try { var v = JSON.parse(localStorage.getItem('qt.' + k)); return v == null ? d : v; } catch (e) { return d; } };
Q.save = function (k, v) { try { localStorage.setItem('qt.' + k, JSON.stringify(v)); return true; } catch (e) { return false; } };
Q.rid = function (n, abc) {
  abc = abc || 'abcdefghijkmnpqrstuvwxyz23456789'; var r = new Uint8Array(n), s = ''; crypto.getRandomValues(r);
  for (var i = 0; i < n; i++) s += abc[r[i] % abc.length]; return s;
};
Q.shuffle = function (a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; };
Q.json = function (u) { return fetch(u).then(function (r) { if (!r.ok) throw Error(u + ' ' + r.status); return r.json(); }); };
Q.loadBank = function () {
  if (Q.bank) return Promise.resolve();
  return Promise.all([Q.json('fragor.json'), Q.json('karta.json')]).then(function (r) {
    Q.bank = r[0]; Q.geo = r[1]; Q.by = {}; Q.bank.forEach(function (q) { Q.by[q.id] = q; });
  });
};

/* ---------- Loggen: {pid:{n:namn, e:[[tid, frågeid, rätt, kategoriindex]]}} ---------- */
Q.log = Q.load('log', {});
Q.hooks = Q.load('krokar', {});
/* Kort berättelse om svaret, samma på tv och mobil */
Q.about = function (q) { var t = [q.f, q.t].filter(Boolean).join(' '); return t || q.k ? Q.el('div', { class: 'fakta' }, [q.k ? Q.el('h2', {}, 'Så känner ni igen det') : null, q.k ? Q.el('p', {}, q.k) : null, Q.el('h2', {}, 'Värt att veta'), Q.el('p', {}, t)]) : null; };
/* Ljudfiler: musik har en fil, språk har flera klipp och får ett slumpat per gång */
Q.sound = function (q, clip) { return q.tal ? 'tal/' + q.tal[(clip || 0) % q.tal.length].f + '.mp3' : q.au ? 'audio/' + q.au + '.mp3' : null; };
Q.clip = function (q) { return q.tal ? Math.floor(Math.random() * q.tal.length) : 0; };
/* Det som sägs i klippet, med svensk översättning när den finns */
Q.said = function (q, clip) { var c = q.tal && q.tal[(clip || 0) % q.tal.length]; return c && c.x ? Q.el('div', { class: 'sagt' }, [Q.el('p', { dir: 'auto' }, c.x), c.sv ? Q.el('p', { class: 'ov' }, 'Betyder ungefär: ' + c.sv) : null]) : null; };
Q.addEvents = function (pid, name, ev) {
  var p = Q.log[pid] || (Q.log[pid] = { n: name, e: [] }), have = {}, added = 0;
  if (name) p.n = name;
  p.e.forEach(function (x) { have[x[0] + x[1]] = 1; });
  (ev || []).forEach(function (x) { if (Array.isArray(x) && !have[x[0] + x[1]]) { have[x[0] + x[1]] = 1; p.e.push(x); added++; } });
  if (added) p.e.sort(function (a, b) { return a[0] - b[0]; });
  Q.save('log', Q.log); return added;
};
Q.counts = function () { var o = {}; for (var p in Q.log) o[p] = Q.log[p].e.length; return o; };
Q.logParts = function () {
  var out = []; for (var p in Q.log) { var e = Q.log[p].e; for (var i = 0; i === 0 || i < e.length; i += 200) out.push({ pid: p, n: Q.log[p].n, e: e.slice(i, i + 200) }); } return out;
};
// Minnet för en spelare: l = rätt i rad, ok = kan frågan (rätt från början, eller två rätt i rad efter en miss).
// Svar under samma namn räknas ihop, så att en ny mobil inte nollställer det spelaren kan.
Q.memory = function (pid) {
  var m = {}, p = Q.log[pid]; if (!p) return m; var key = function (x) { return String(x.n || '').trim().toLowerCase(); }, ev = [];
  for (var o in Q.log) if (o === pid || key(p) && key(Q.log[o]) === key(p)) ev = ev.concat(Q.log[o].e);
  ev.sort(function (a, b) { return a[0] - b[0]; }).forEach(function (x) { var s = m[x[1]] || (m[x[1]] = { l: 0, t: 0, miss: false }); if (x[2]) s.l++; else { s.l = 0; s.miss = true; } s.t = x[0]; });
  for (var k in m) { m[k].ok = m[k].l >= (m[k].miss ? 2 : 1); m[k].due = m[k].ok ? Infinity : m[k].t + Q.STEPS[m[k].l]; }
  return m;
};
// Frågor som prövar samma sak, till exempel "huvudstaden i X" och "Y är huvudstad i".
Q.twin = function (q) { var p = q.id.slice(0, 4), r = q.id.slice(4), t = { 'cap-': 'h', 'rev-': 'h', 'kar-': 'p', 'mar-': 'p', 'lan-': 'l', 'lam-': 'l' }[p]; return t ? t + r : q.id; };
// Samma land, stad eller tonsättare ska inte komma två gånger i samma omgång.
Q.topic = function (q) { var p = q.id.slice(0, 4), r = q.id.slice(4); return /^(cap|rev|kap|fla)-/.test(p) ? 'land' + r : /^st[al]-/.test(p) ? 'stad' + r : q.n || Q.twin(q); };
// Väljer frågor: högst en tredjedel som någon har missat och som är dags att repetera, resten nya.
// Det alla kan kommer bara tillbaka när allt annat är slut. Med onlyNew kommer aldrig en fråga som någon har fått förut.
Q.choose = function (pids, n, cats, now, onlyNew) {
  now = now || Date.now(); var mem = pids.map(Q.memory), due = [], fresh = {}, twins = [], wait = [], known = [], seen = {}, topics = {}, out = [];
  var isSeen = function (q) { return mem.some(function (m) { return m[q.id]; }); };
  Q.bank.forEach(function (q) { if (isSeen(q)) seen[Q.twin(q)] = 1; });
  Q.bank.forEach(function (q) {
    if (cats.indexOf(q.c) < 0) return;
    if (!isSeen(q)) { if (seen[Q.twin(q)]) twins.push(q); else { var c = fresh[q.c] || (fresh[q.c] = {}); (c[q.s] = c[q.s] || []).push(q); } return; }
    if (onlyNew) return;
    var d = Infinity, t = 0; mem.forEach(function (m) { var x = m[q.id]; if (x) { d = Math.min(d, x.due); t = Math.max(t, x.t); } });
    if (d <= now) due.push({ q: q, d: d }); else if (d < Infinity) wait.push({ q: q, d: d }); else known.push({ q: q, d: t });
  });
  var byD = function (a, b) { return a.d - b.d; }, get = function (x) { return x.q; };
  var add = function (q) { var t = Q.topic(q); if (out.length >= n || topics[t] || out.indexOf(q) >= 0) return false; topics[t] = 1; out.push(q); return true; };
  due = due.sort(byD).map(get); var max = Math.ceil(n / 3); due.forEach(function (q) { if (out.length < max) add(q); });
  var order = Q.shuffle(cats), guard = 0;
  while (out.length < n && guard++ < 3000) {
    var c = order[guard % order.length], subs = Object.keys(fresh[c] || {}); if (!subs.length) continue;
    var s = subs[Math.floor(Math.random() * subs.length)], l = fresh[c][s];
    // De mest kända länderna kommer före de mindre kända.
    var easy = l.filter(function (q) { return q.l !== 2; }), pool = easy.length && Math.random() < .9 ? easy : l;
    var q = pool[Math.floor(Math.random() * pool.length)];
    l.splice(l.indexOf(q), 1); if (!l.length) delete fresh[c][s]; add(q);
  }
  Q.shuffle(twins).concat(due, wait.sort(byD).map(get), known.sort(byD).map(get)).forEach(add);
  out = Q.shuffle(out);
  for (var i = 1; i < out.length; i++) if (out[i].c === out[i - 1].c) for (var j = i + 1; j < out.length; j++) if (out[j].c !== out[i - 1].c) { var t = out[i]; out[i] = out[j]; out[j] = t; break; }
  // En musikfråga följs direkt av en fråga om tonsättaren, om ingen har fått den förut.
  out.slice().forEach(function (q) {
    if (!q.n || !Q.by[q.n] || isSeen(Q.by[q.n])) return; var f = Q.by[q.n], k = out.indexOf(f); if (k >= 0) out.splice(k, 1);
    else if (out.length > 2) { for (var z = out.length - 1; z >= 0; z--) if (out[z] !== q && !out[z].n && !out[z].fol) { out.splice(z, 1); break; } }
    out.splice(out.indexOf(q) + 1, 0, f);
  });
  return out.slice(0, n);
};

/* ---------- Bild från Wikipedia: huvudbilden i artikeln ---------- */
Q.imgCache = {};
Q.image = function (q) {
  if (!q.img) return Promise.resolve(null);
  if (q.img.f) return Promise.resolve('flaggor/' + q.img.f + '.svg');
  if (Q.imgCache[q.id]) return Q.imgCache[q.id];
  var api = 'https://en.wikipedia.org/w/api.php?action=query&format=json&origin=*&redirects=1&prop=pageimages&piprop=thumbnail&pithumbsize=1000&titles=' + encodeURIComponent(q.img.w);
  var p = Q.json(api).then(function (r) {
    var pg = r.query.pages, k = Object.keys(pg)[0], t = pg[k].thumbnail; if (!t) throw Error('ingen bild'); return t.source;
  }).then(function (u) { return new Promise(function (ok, no) { var i = new Image(); i.onload = function () { ok(u); }; i.onerror = function () { no(Error('bild')); }; i.src = u; }); });
  p = Promise.race([p, new Promise(function (ok, no) { setTimeout(function () { no(Error('tid')); }, 9000); })]);
  Q.imgCache[q.id] = p; p.then(null, function () { delete Q.imgCache[q.id]; }); return p;
};
Q.norm = function (s) { return String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim(); };
Q.lev = function (a, b) {
  var p = [], i, j; for (j = 0; j <= b.length; j++) p[j] = j;
  for (i = 1; i <= a.length; i++) { var d = p[0]; p[0] = i; for (j = 1; j <= b.length; j++) { var t = p[j]; p[j] = Math.min(p[j] + 1, p[j - 1] + 1, d + (a[i - 1] === b[j - 1] ? 0 : 1)); d = t; } }
  return p[b.length];
};
// Förslag till rättning av fritt svar. Spelaren har alltid sista ordet.
Q.match = function (given, right, q) {
  // Språknamn liknar varandra ("ryska", "norska"), så där godtas ett stavfel bara om det inte blir ett annat språk.
  if (q && q.tal) {
    var v = Q.norm(given), ok = [right].concat(right.split(/[()]/), q.alt || []).map(Q.norm).filter(Boolean); if (ok.indexOf(v) >= 0) return true;
    if (v.length < 5 || Q.bank.some(function (x) { return x.tal && x !== q && x.a.split(/[()]/).map(Q.norm).indexOf(v) >= 0; })) return false;
    return ok.some(function (o) { return Q.lev(v, o) <= 1; });
  }
  var g = Q.norm(given), r = Q.norm(right); if (!g) return false; if (g === r) return true;
  if (/^\d/.test(r) && r.indexOf(' ') < 0) return false;
  var last = r.split(' ').pop(); if (r.split(' ').length <= 4 && last.length > 3 && Q.lev(g, last) <= (last.length > 6 ? 1 : 0)) return true;
  return r.length > 4 && Q.lev(g, r) <= Math.floor(r.length / 6) + 1;
};

/* ---------- Förbindelsen ---------- */
Q.b64 = function (u) { var s = ''; for (var i = 0; i < u.length; i++) s += String.fromCharCode(u[i]); return btoa(s); };
Q.unb64 = function (s) { var b = atob(s), u = new Uint8Array(b.length); for (var i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; };
Q.Net = function (code, host, onmsg, onstate) {
  var self = this; self.on = false; self.idx = 0; self.dead = false;
  var te = new TextEncoder(), key, topic, cl, tries = 0, brokers = Q.BROKERS;
  var m = location.search.match(/[?&]broker=([\w.:-]+)/); if (m) { var hp = m[1].split(':'); brokers = [{ h: hp[0], p: +hp[1], plain: true }]; }
  var sha = function (s) { return crypto.subtle.digest('SHA-256', te.encode(s)); };
  self.ready = Promise.all([sha('rum:' + code), sha('nyckel:' + code)]).then(function (r) {
    topic = 'quiztranaren/' + Array.prototype.map.call(new Uint8Array(r[0]).slice(0, 12), function (x) { return ('0' + x.toString(16)).slice(-2); }).join('');
    return crypto.subtle.importKey('raw', r[1], 'AES-GCM', false, ['encrypt', 'decrypt']);
  }).then(function (k) { key = k; });
  function connect() {
    if (self.dead) return; var b = brokers[self.idx % brokers.length];
    cl = new Paho.Client(b.h, b.p, '/mqtt', 'qt' + Q.rid(12)); var mine = cl;
    cl.onConnectionLost = function () { if (mine !== cl) return; self.on = false; onstate(false); setTimeout(connect, 1500); };
    cl.onMessageArrived = function (msg) {
      var raw; try { raw = Q.unb64(msg.payloadString); } catch (e) { return; }
      crypto.subtle.decrypt({ name: 'AES-GCM', iv: raw.slice(0, 12) }, key, raw.slice(12)).then(function (d) { onmsg(JSON.parse(new TextDecoder().decode(d))); }).then(null, function (e) { if (e && e.name !== 'OperationError') console.error(e); });
    };
    cl.connect({
      useSSL: !b.plain, timeout: 7, keepAliveInterval: 25, cleanSession: true,
      onSuccess: function () { if (mine !== cl) return; tries = 0; self.on = true; cl.subscribe(topic + (host ? '/upp' : '/ner')); onstate(true, self.idx % brokers.length); },
      onFailure: function () { if (mine !== cl) return; tries++; if (!self.locked) self.idx++; onstate(false, null, tries); setTimeout(connect, Math.min(1000 * tries, 6000)); }
    });
  }
  self.start = function (i) { self.idx = i || 0; self.ready.then(connect, function () { onstate(false, null, 99); }); };
  self.hop = function () { self.idx++; var o = cl; cl = null; self.on = false; try { o.disconnect(); } catch (e) { } connect(); };
  self.close = function () { self.dead = true; var o = cl; cl = null; try { o.disconnect(); } catch (e) { } };
  self.send = function (o) {
    if (!self.on) return false; var iv = crypto.getRandomValues(new Uint8Array(12));
    crypto.subtle.encrypt({ name: 'AES-GCM', iv: iv }, key, te.encode(JSON.stringify(o))).then(function (c) {
      var d = new Uint8Array(c), u = new Uint8Array(12 + d.length); u.set(iv); u.set(d, 12);
      var ms = new Paho.Message(Q.b64(u)); ms.destinationName = topic + (host ? '/ner' : '/upp'); try { cl.send(ms); } catch (e) { }
    }); return true;
  };
};
Q.boot = function () {
  if (!window.crypto || !crypto.subtle || !window.fetch) { Q.show(Q.el('div', { class: 'mid' }, [Q.el('h1', {}, 'Webbläsaren är för gammal'), Q.el('p', {}, 'Öppna sidan på en dator eller mobil och spegla skärmen till tv:n i stället.')]), 'tv'); return; }
  var h = location.hash.slice(1), m = h.match(/^([a-z0-9]{6})-(\d)$/);
  if (m) Q.phone(m[1], +m[2]); else if (h === 'spela' || (matchMedia('(max-width:700px)').matches && h !== 'tv')) Q.phone(); else Q.tv();
  addEventListener('hashchange', function () { location.reload(); });
};
