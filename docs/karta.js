// Blindkartan: ritar, zoomar och mäter avstånd.
(function () {
  var V = { sverige: [9.5, 55.1, 25, 69.2], europa: [-12, 34.5, 45, 71], afrika: [-20, -36, 55, 38.5], asien: [26, -11, 147, 66], nordamerika: [-168, 6, -50, 72], sydamerika: [-84, -56.5, -33, 13.5], oceanien: [108, -48, 180, 4], varlden: [-180, -58, 180, 84] };
  // Så nära, i km, räknas en utsatt nål som rätt.
  var TOL = { sverige: 60, europa: 200, afrika: 350, asien: 450, nordamerika: 400, sydamerika: 350, oceanien: 400, varlden: 900 };
  var R = Math.PI / 180;
  function merc(lat, w) { return w ? lat * 1.25 : Math.log(Math.tan(Math.PI / 4 + Math.max(-84, Math.min(84, lat)) * R / 2)) / R; }
  function inv(y, w) { return w ? y / 1.25 : (2 * Math.atan(Math.exp(y * R)) - Math.PI / 2) / R; }
  function dist(a, b) { var x = Math.sin((b[1] - a[1]) * R / 2), y = Math.sin((b[0] - a[0]) * R / 2); return 12742 * Math.asin(Math.sqrt(x * x + Math.cos(a[1] * R) * Math.cos(b[1] * R) * y * y)); }
  function inside(p, rings) { var c = false; rings.forEach(function (r) { for (var i = 0, j = r.length - 1; i < r.length; j = i++) if ((r[i][1] > p[1]) !== (r[j][1] > p[1]) && p[0] < (r[j][0] - r[i][0]) * (p[1] - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0]) c = !c; }); return c; }
  function toLines(p, ls) {
    var best = 1e9, k = Math.cos(p[1] * R); ls.forEach(function (l) {
      for (var i = 1; i < l.length; i++) { var a = l[i - 1], b = l[i], dx = (b[0] - a[0]) * k, dy = b[1] - a[1], t = ((p[0] - a[0]) * k * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy || 1); t = Math.max(0, Math.min(1, t)); best = Math.min(best, dist(p, [a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])])); }
    }); return best;
  }
  function shapeOf(m) { if (m.s) return { p: Q.geo.s[m.s] }; if (m.t) return Q.geo.T[m.t]; return { xy: m.xy }; }
  Q.judgeMap = function (m, p) {
    var s = shapeOf(m), tol = TOL[m.v], km;
    if (s.xy) km = dist(p, s.xy); else if (s.l) { km = toLines(p, s.l); tol *= .7; } else { km = inside(p, s.p) ? 0 : toLines(p, s.p); tol *= m.s ? .25 : .4; }
    return { km: Math.round(km), ok: km <= tol };
  };
  // opt: {view, target, pins:[{p,c,n}], onpick, zoom}
  Q.Map = function (opt) {
    var cv = Q.el('canvas', { class: 'karta', 'aria-label': 'Karta utan namn' }), g = cv.getContext('2d'), b = V[opt.view], w = opt.view === 'varlden';
    var k = 1, ox = 0, oy = 0, W = 0, H = 0, dpr = Math.min(window.devicePixelRatio || 1, 2), base, bx, by, pick = opt.pick || null, raf;
    function fit() {
      W = cv.clientWidth; H = cv.clientHeight; if (!W || !H) return; cv.width = W * dpr; cv.height = H * dpr;
      var y1 = merc(b[3], w), y0 = merc(b[1], w); base = Math.min(W / (b[2] - b[0]), H / (y1 - y0)); bx = (W - base * (b[2] - b[0])) / 2; by = (H - base * (y1 - y0)) / 2; draw();
    }
    function xy(p) { return [((p[0] - b[0]) * base + bx) * k + ox, ((merc(b[3], w) - merc(p[1], w)) * base + by) * k + oy]; }
    function un(x, y) { return [((x - ox) / k - bx) / base + b[0], inv(merc(b[3], w) - ((y - oy) / k - by) / base, w)]; }
    function path(rs, close) { g.beginPath(); rs.forEach(function (r) { for (var i = 0; i < r.length; i++) { var q = xy(r[i]); if (i) g.lineTo(q[0], q[1]); else g.moveTo(q[0], q[1]); } if (close) g.closePath(); }); }
    function draw() {
      if (!W) return; g.setTransform(dpr, 0, 0, dpr, 0, 0); g.fillStyle = '#a9cdd3'; g.fillRect(0, 0, W, H); g.lineJoin = 'round';
      path(Q.geo.c, true); g.fillStyle = '#f6ecd2'; g.fill('evenodd'); g.strokeStyle = '#a08d68'; g.lineWidth = 1; g.stroke();
      if (opt.view === 'sverige') { g.strokeStyle = '#c4b28a'; for (var n in Q.geo.s) { path(Q.geo.s[n], true); g.stroke(); } }
      path(Q.geo.lakes, true); g.fillStyle = '#a9cdd3'; g.fill();
      if (opt.target) {
        var s = shapeOf(opt.target);
        if (s.xy) dot(s.xy, '#0b7a43', 9, true); else if (s.l) { path(s.l); g.strokeStyle = '#fff'; g.lineWidth = 8; g.stroke(); g.strokeStyle = '#c4262e'; g.lineWidth = 4; g.stroke(); }
        else { path(s.p, true); g.fillStyle = 'rgba(196,38,46,.62)'; g.fill('evenodd'); g.strokeStyle = '#8d141b'; g.lineWidth = 2; g.stroke(); }
      }
      (opt.pins || []).forEach(function (p) { dot(p.p, p.c, 9, false, p.n); }); if (pick) dot(pick, '#c4262e', 10);
    }
    function dot(p, c, r, star, name) {
      var q = xy(p); g.beginPath(); g.arc(q[0], q[1], r, 0, 7); g.fillStyle = c; g.fill(); g.lineWidth = 3; g.strokeStyle = '#fff'; g.stroke();
      if (star) { g.beginPath(); g.arc(q[0], q[1], r + 8, 0, 7); g.strokeStyle = c; g.stroke(); }
      if (name) { g.font = '700 ' + Math.max(14, W / 55) + 'px "Familjen Grotesk",sans-serif'; g.lineWidth = 5; g.strokeStyle = '#fff'; g.fillStyle = '#1f2a24'; g.strokeText(name, q[0] + r + 6, q[1] + 5); g.fillText(name, q[0] + r + 6, q[1] + 5); }
    }
    function later() { if (raf) return; raf = requestAnimationFrame(function () { raf = 0; draw(); }); }
    function clamp() { k = Math.max(1, Math.min(8, k)); ox = Math.min(0, Math.max(W - W * k, ox)); oy = Math.min(0, Math.max(H - H * k, oy)); later(); }
    if (opt.onpick) {
      var P = {}, moved = 0, last;
      cv.style.touchAction = 'none';
      cv.addEventListener('pointerdown', function (e) { try { cv.setPointerCapture(e.pointerId); } catch (x) { } P[e.pointerId] = [e.offsetX, e.offsetY]; if (Object.keys(P).length === 1) moved = 0; else moved = 99; last = null; });
      cv.addEventListener('pointermove', function (e) {
        if (!P[e.pointerId]) return; var o = P[e.pointerId], n = [e.offsetX, e.offsetY], ks = Object.keys(P); P[e.pointerId] = n;
        if (ks.length === 1) { moved += Math.abs(n[0] - o[0]) + Math.abs(n[1] - o[1]); if (moved > 8) { ox += n[0] - o[0]; oy += n[1] - o[1]; clamp(); } }
        else { var a = P[ks[0]], c = P[ks[1]], d = Math.hypot(a[0] - c[0], a[1] - c[1]), mx = (a[0] + c[0]) / 2, my = (a[1] + c[1]) / 2; if (last) { var z = Math.max(1, Math.min(8, k * d / last[0])) / k; ox = mx - (last[1] - ox) * z; oy = my - (last[2] - oy) * z; k *= z; clamp(); } last = [d, mx, my]; }
      });
      var up = function (e) { if (!P[e.pointerId]) return; delete P[e.pointerId]; last = null; if (e.type === 'pointerup' && moved <= 8) { pick = un(e.offsetX, e.offsetY); later(); opt.onpick([+pick[0].toFixed(3), +pick[1].toFixed(3)]); } };
      cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
    }
    cv.zoom = function (f) { ox = W / 2 - (W / 2 - ox) * f; oy = H / 2 - (H / 2 - oy) * f; k *= f; clamp(); };
    if (window.ResizeObserver) new ResizeObserver(fit).observe(cv); else { setTimeout(fit, 60); addEventListener('resize', fit); }
    return cv;
  };
})();
