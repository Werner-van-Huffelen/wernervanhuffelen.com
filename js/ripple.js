/* Ripple · the hero's wave as the page changes (2026-12-12, Werner: "I had this page transition ripple effect on my
   portfolio website which is no longer there, can you bring it back"). Going from one page of the site to another, the
   new page arrives the way the colours do when the nav's button switches light and dark (js/contrast.js): square by
   square on the grid, from where the visitor clicked outwards, with a soft light of the accent at the front. The
   case pictures still glide into place above it (their view-transition-name), as they did before.

   It rides the browser's own page transition (css/contrast.css: @view-transition, only without reduced motion): the
   new page is told by pagereveal, which has to be listened for before the page is first drawn, so this script is not
   deferred. Where the browser has no page transitions there is nothing to do: the page simply opens.

   The wave itself (the grid it runs on, the stepped shape of what has turned, the light at the front) is shared with
   the light and dark switch: window.cxWave. */
(function () {
  var d = document, r = d.documentElement;
  var ease = function (t) { return 1 - (1 - t) * (1 - t); };

  /* the grid the wave runs on: the hero's own where there is one (its squares and lines, so the wave lands on them),
     otherwise the same squares (1/32 of the width between the margins, 1/16 on a phone) from the left margin */
  function lattice() {
    var g = d.querySelector('.cx-1 .grid'), W = r.clientWidth, s, gr, m, sc, cs;
    if (g) {
      sc = g.closest('.cx-1'); cs = getComputedStyle(sc); gr = g.getBoundingClientRect(); m = parseFloat(cs.paddingLeft);
      s = (sc.getBoundingClientRect().width - m - parseFloat(cs.paddingRight)) / (parseFloat(cs.getPropertyValue('--cols')) || 32);   /* as js/heroes.js measures it */
      if (s > 0) return { c: s, x0: gr.left + m, y0: gr.top + (parseFloat(cs.getPropertyValue('--gh')) || 1200) };   /* --gh: the timeline's depth in the grid, more on the largest screens (css/heroes-c.css) */
    }
    m = parseFloat(getComputedStyle(d.querySelector('.foot') || d.body || r).paddingLeft) || 16;
    s = (W - 2 * m) / (W <= 760 ? 16 : 32);
    return { c: s, x0: m, y0: -(scrollY % s) };
  }

  /* A wave from (ox, oy), dur ms long. Returns the canvas of its light (to be in the new page when the browser takes its
     picture of it) and start(), to call once the transition is ready: it reveals ::view-transition-new(root) along the
     wave and draws the light. */
  function make(ox, oy, dur, deep) {
    var L = lattice(), c = L.c, W = r.clientWidth, H = innerHeight, B = deep * c;
    var far = Math.sqrt(Math.pow(Math.max(ox, W - ox), 2) + Math.pow(Math.max(oy, H - oy), 2)) + c, end = far + B;
    var j0 = Math.floor(-L.y0 / c) - 1, j1 = Math.ceil((H - L.y0) / c), alive = true;
    /* what has turned at reach R: on each row of squares, the run whose middles are within R of the origin (one run a
       row, as a circle crosses a row once). The rows with a run follow one another (the widest at the origin's row), so
       together they are one stepped shape: drawn as its outline, down the right-hand steps and back up the left. Not
       as a rectangle a row (until 2026-11-19, Werner: "there are still some visible lines (traces that dissappear)
       shortly after you toggle between ligth and dark mode"): drawn on the graphics card, rectangles that meet edge to
       edge can leave a hairline of the old colours along each row's edge until the switch ends */
    var turned = function (R) {
      var rows = [], j, y, dy, h, a, z, p, i, f = function (v) { return v.toFixed(1); };
      for (j = j0; j <= j1; j++) {
        y = L.y0 + j * c; dy = y + c / 2 - oy;
        if (Math.abs(dy) >= R) continue;
        h = Math.sqrt(R * R - dy * dy);
        a = Math.ceil((ox - h - L.x0 - c / 2) / c); z = Math.floor((ox + h - L.x0 - c / 2) / c);
        if (z < a) continue;
        rows.push([y, L.x0 + a * c, L.x0 + (z + 1) * c]);   /* top, left, right */
      }
      if (!rows.length) return 'path("M0 0Z")';
      p = 'M' + f(rows[0][1]) + ' ' + f(rows[0][0]);
      for (i = 0; i < rows.length; i++) p += 'H' + f(rows[i][2]) + 'V' + f(rows[i][0] + c);
      for (i = rows.length - 1; i >= 0; i--) p += 'H' + f(rows[i][1]) + 'V' + f(rows[i][0]);
      return 'path("' + p + 'Z")';
    };
    /* the light at the front: a soft glow of the new accent, deepest just behind the front, over the band's depth
       (deep squares); no squares or lines of its own */
    var cv = d.createElement('canvas'), cx = cv.getContext && cv.getContext('2d'), dpr = Math.min(window.devicePixelRatio || 1, 2);
    cv.className = 'tw'; cv.setAttribute('aria-hidden', 'true');
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); cv.style.width = W + 'px'; cv.style.height = H + 'px';
    var t0 = 0, acc = '', A = function (a) { return 'rgba(' + acc + ',' + a + ')'; };
    var drop = function () { alive = false; if (cv.parentNode) cv.parentNode.removeChild(cv); };
    var draw = function (now) {
      if (!alive || !cx) { drop(); return; }
      if (!t0) { t0 = now; acc = getComputedStyle(r).getPropertyValue('--acc').trim() || '124,107,255'; }   /* the new page's accent: lime on the dark page, violet on the light one */
      var t = Math.min(1, (now - t0) / dur), R = ease(t) * end, g;
      cx.setTransform(dpr, 0, 0, dpr, 0, 0); cx.clearRect(0, 0, W, H);
      g = cx.createRadialGradient(ox, oy, Math.max(0, R - B), ox, oy, R + c);
      g.addColorStop(0, A('0')); g.addColorStop(0.74, A('.16')); g.addColorStop(1, A('0'));
      cx.fillStyle = g; cx.fillRect(0, 0, W, H);
      if (t < 1) requestAnimationFrame(draw); else drop();
    };
    return {
      cv: cv, drop: drop,
      start: function () {
        var frames = [], n = Math.ceil(dur / 16), k;
        for (k = 0; k <= n; k++) frames.push({ offset: k / n, clipPath: turned(ease(k / n) * end), easing: 'step-end' });
        r.animate(frames, { duration: dur, pseudoElement: '::view-transition-new(root)' });
        requestAnimationFrame(draw);
      }
    };
  }
  window.cxWave = { make: make };

  /* where the visitor clicked, for the next page: kept for a few seconds, in this tab only */
  var KEY = 'cx-ripple', DUR = 1200, DEEP = 6;   /* the switch's length and depth (js/contrast.js), so the two waves are one */
  addEventListener('click', function (e) {
    var a = e.target && e.target.closest ? e.target.closest('a[href]') : null;
    if (!a) return;
    try { sessionStorage.setItem(KEY, JSON.stringify({ x: e.clientX, y: e.clientY, w: r.clientWidth, t: Date.now() })); } catch (x) { /* no storage: from the middle */ }
  }, true);

  addEventListener('pagereveal', function (e) {
    var vt = e.viewTransition;
    if (!vt) return;
    var o = null, W = r.clientWidth, H = innerHeight;
    try { o = JSON.parse(sessionStorage.getItem(KEY) || 'null'); sessionStorage.removeItem(KEY); } catch (x) { o = null; }
    /* from the click, when it was this one (just now, at this width; a click made with the keyboard has no place: 0,0);
       otherwise (the browser's back and forward) from the middle of the screen */
    var ox = W / 2, oy = H / 2;
    if (o && Date.now() - o.t < 5000 && Math.abs(o.w - W) < 2 && (o.x || o.y)) { ox = o.x; oy = o.y; }
    var w = make(ox, oy, DUR, DEEP);
    r.classList.add('rippling');
    (d.body || r).appendChild(w.cv);
    vt.ready.then(w.start, w.drop);
    var done = function () { r.classList.remove('rippling'); w.drop(); };
    vt.finished.then(done, done);
  });
})();
