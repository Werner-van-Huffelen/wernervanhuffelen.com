/* Intro · three loading intros for the homepage, to choose from (css/intro.css has what each one is).
   Intro.play('a' | 'b' | 'c') runs one: 'a' holds the page's own parts back while the hero plays, 'b' and 'c' build a
   layer over the page and take it away again. When the intro starts to
   leave, the document gets an 'intro:reveal' event (the hero waits for it, js/heroes.js); when it is gone, 'intro:done'.
   A click, a key or the wheel skips it. The page's head decides whether one plays at all (index.html). */
(function () {
  var d = document, r = d.documentElement, live = null;
  var outExpo = function (t) { return t >= 1 ? 1 : 1 - Math.pow(2, -10 * t); };
  var inOut = function (t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
  var clamp = function (v) { return v < 0 ? 0 : v > 1 ? 1 : v; };
  var el = function (tag, cls, html) { var e = d.createElement(tag); if (cls) e.className = cls; if (html) e.innerHTML = html; return e; };

  /* the hero's grid: the size of a square and where its lines stand, as js/contrast.js measures it for the theme's wave */
  function lattice() {
    var g = d.querySelector('.cx-1 .grid'), W = r.clientWidth, s, m, sc, cs, gr;
    if (g) {
      sc = g.closest('.cx-1'); cs = getComputedStyle(sc); gr = g.getBoundingClientRect(); m = parseFloat(cs.paddingLeft);
      s = (sc.getBoundingClientRect().width - m - parseFloat(cs.paddingRight)) / (parseFloat(cs.getPropertyValue('--cols')) || 32);
      if (s > 0) return { c: s, x0: gr.left + m, y0: gr.top + 1200 };
    }
    m = 16; s = (W - 2 * m) / (W <= 760 ? 16 : 32);
    return { c: s, x0: m, y0: 0 };
  }

  /* one run: its timers and frames, so a skip or a replay can stop them all */
  function Run(root) {
    var timers = [], frames = [], dead = false;
    return {
      root: root,
      at: function (ms, fn) { timers.push(setTimeout(function () { if (!dead) fn(); }, ms)); },
      tween: function (ms, fn, done) {
        var t0 = performance.now(), id = frames.length;
        var step = function (now) {
          if (dead) return;
          var t = clamp((now - t0) / ms); fn(t);
          if (t < 1) frames[id] = requestAnimationFrame(step); else if (done) done();
        };
        frames.push(requestAnimationFrame(step));
      },
      stop: function () { dead = true; timers.forEach(clearTimeout); frames.forEach(cancelAnimationFrame); }
    };
  }

  var V = {};

  /* 1 · Zero to shipped: the hero's own animation is the loading state (2026-12-09, Werner: "make the Zero to shipped
     animation on the homepage the loading state, hide rest of the UI (subheader & menubar)"). Nothing is built here:
     while html.intro-load is set, the nav, the hero's sentence and what follows the hero are held back (css/intro.css)
     and the hero plays as it always does, the word rolling from sketched to shipped as the dot runs the timeline.
     When "shipped" lands, the headline goes back to its own size and place and the rest fades in. */
  var LAND = 3300, HOLD = 60;                                                /* "shipped" has rolled in and the dot is coming to rest 3.3s after the hero's animation starts (css/intro.css: 3.6s in all); the headline moves off as it does */
  /* while it loads the headline is larger and stands lower, its foot where the sentence's foot will be (2026-12-09,
     Werner: "make the title bigger and move it down, after the animation is done, move it to its original place and
     scale it down to the original size"). How much larger: up to 1.6, less where the longest word or the hero's
     height leaves less room (a phone has room for very little). Set as --intro-s and --intro-dy for css/intro.css */
  function fit() {
    var h = d.querySelector('.cx-1 h1'), lede = d.querySelector('.cx-1 .lede'), sec = d.querySelector('.cx-1');
    if (!h || !sec) { r.classList.add('intro-set'); return; }
    var was = h.style.transform; h.style.transition = 'none'; h.style.transform = 'none';
    var hb = h.getBoundingClientRect(), cs = getComputedStyle(sec), room = sec.getBoundingClientRect().width - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
    var dy = lede ? Math.max(0, lede.getBoundingClientRect().bottom - hb.bottom) : 0, wide = 0, rg = d.createRange();
    [].forEach.call(h.querySelectorAll('.roll>span>span'), function (w) { rg.selectNodeContents(w); wide = Math.max(wide, rg.getBoundingClientRect().width); });
    var k = Math.min(1.6, wide ? room / wide * 0.98 : 1.6, hb.height ? (hb.bottom + dy - sec.getBoundingClientRect().top - 72) / hb.height : 1.6);
    h.style.transform = was; void h.offsetWidth; h.style.transition = '';
    r.style.setProperty('--intro-s', Math.max(1, k).toFixed(3)); r.style.setProperty('--intro-dy', dy.toFixed(1) + 'px');
    r.classList.add('intro-set');
  }
  function load() {
    if (live) live.finish(true);
    var over = false, timer = 0, roll = d.querySelector('.cx-1 .roll>span');
    r.classList.remove('intro-hold', 'intro-wait', 'intro-shown'); r.classList.add('intro-load');
    r.classList.remove('intro-set'); fit();
    if (d.fonts && d.fonts.ready) d.fonts.ready.then(function () { if (!over) fit(); });   /* the headline's font may arrive after the first measure */
    var started = function (e) { if (e.target !== roll) return; clearTimeout(timer); timer = setTimeout(finish, LAND + HOLD); };
    var finish = function () {
      if (over) return; over = true; clearTimeout(timer);
      if (roll) roll.removeEventListener('animationstart', started);
      ['keydown', 'wheel', 'pointerdown', 'touchmove'].forEach(function (t) { removeEventListener(t, skip, true); });
      r.classList.remove('intro-load'); r.classList.add('intro-shown'); live = null;
      d.dispatchEvent(new CustomEvent('intro:done'));
    };
    var skip = function (e) { if (e.type === 'keydown' && (e.metaKey || e.ctrlKey || e.altKey)) return; finish(); };
    ['keydown', 'wheel', 'pointerdown', 'touchmove'].forEach(function (t) { addEventListener(t, skip, { capture: true, passive: true }); });
    if (roll) roll.addEventListener('animationstart', started);
    timer = setTimeout(finish, roll ? LAND + 2500 : 0);                     /* should the hero never start: do not keep the page back */
    live = { finish: finish };
    d.dispatchEvent(new CustomEvent('intro:reveal'));
  }

  /* 2 · Full stop: the name rises, the stop lands, grows over the whole screen, then opens from the same point */
  V.b = function (run, reveal, end) {
    var o = run.root;
    o.innerHTML =
      '<div class="i-paper"></div><i class="i-flood"></i>' +
      '<p class="i-name" aria-hidden="true"><span><span class="i-l"><span>Werner</span></span><span class="i-l"><span>van Huffelen<i class="i-stop"></i></span></span></span></p>' +
      '<i class="i-hole"></i>';
    var stop = o.querySelector('.i-stop'), flood = o.querySelector('.i-flood');
    run.at(30, function () { o.classList.add('on'); });
    run.at(760, function () { o.classList.add('dot'); });
    run.at(1350, function () {
      var b = stop.getBoundingClientRect(), W = innerWidth, H = innerHeight, x = b.left + b.width / 2, y = b.top + b.height / 2;
      var far = Math.sqrt(Math.pow(Math.max(x, W - x), 2) + Math.pow(Math.max(y, H - y), 2)) + 4;
      flood.style.transition = 'none';                                      /* the circle's middle moves to the stop at once; only its size is animated */
      o.style.setProperty('--x', x.toFixed(1) + 'px'); o.style.setProperty('--y', y.toFixed(1) + 'px');
      o.style.setProperty('--far', far.toFixed(0) + 'px'); o.style.setProperty('--wide', (2 * far).toFixed(0) + 'px');
      void o.offsetWidth; flood.style.transition = ''; o.classList.add('flood');
    });
    run.at(2250, function () { reveal(); o.classList.add('open'); run.at(950, end); });
  };

  /* 3 · Construction: the hero's grid is drawn line by line, a frame grows from the middle to the window's size with
     its measure beside it, then the squares go in a wave from the middle, a violet light at its front. The lines stand
     where the hero's own lines stand, so the page's grid is already there when the squares clear. */
  V.c = function (run, reveal, end) {
    var o = run.root, cv = el('canvas'), chip = el('span', 'i-chip', '0 × 0');
    o.appendChild(cv); o.appendChild(chip);
    o.appendChild(el('span', 'i-mono i-note', 'Werner van Huffelen'));
    o.appendChild(el('span', 'i-mono i-note', 'Setting the grid'));
    var cs = getComputedStyle(o), paper = cs.getPropertyValue('--paper').trim() || '#f1f0f3', line = cs.getPropertyValue('--line').trim() || '#d8d5de',
      stopc = cs.getPropertyValue('--stop').trim() || '#7c6bff', card = cs.getPropertyValue('--card').trim() || '#fff', acc = (cs.getPropertyValue('--acc').trim() || '124,107,255');
    var W = innerWidth, H = innerHeight, k = Math.min(devicePixelRatio || 1, 2), L = lattice(), c = L.c, x, y, i, j;
    cv.width = Math.round(W * k); cv.height = Math.round(H * k);
    var g = cv.getContext('2d'), px = function (v) { return Math.round(v * k); };
    /* the lines' places, and the squares between them, in whole device pixels so no seam shows between two squares */
    var xs = [], ys = [];
    for (x = L.x0 - Math.ceil(L.x0 / c) * c; x < W + c; x += c) xs.push(x);
    for (y = L.y0 - Math.ceil(L.y0 / c) * c; y < H + c; y += c) ys.push(y);
    var cx = W / 2, cy = H / 2, far = Math.sqrt(cx * cx + cy * cy) + c, cells = [];
    for (i = 0; i < xs.length - 1; i++) for (j = 0; j < ys.length - 1; j++) {
      var dx = xs[i] + c / 2 - cx, dy = ys[j] + c / 2 - cy;
      cells.push({ x: px(xs[i]), y: px(ys[j]), w: px(xs[i + 1]) - px(xs[i]), h: px(ys[j + 1]) - px(ys[j]), t: Math.sqrt(dx * dx + dy * dy) / far * 0.78 + Math.random() * 0.1 });
    }
    var T = { lines: 900, frame0: 300, frame: 1150, wave0: 1700, wave: 1100 }, t0 = performance.now(), f = 0;
    var draw = function () {
      var t = performance.now() - t0, w, n;
      g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1;
      g.fillStyle = paper; g.fillRect(0, 0, cv.width, cv.height);
      /* the lines: each grows along its length, the ones nearest the middle first, by turns from either end */
      g.fillStyle = line;
      for (n = 0; n < xs.length; n++) {
        w = outExpo(clamp((t - Math.abs(xs[n] - cx) / cx * 380) / (T.lines - 380)));
        if (w > 0) g.fillRect(px(xs[n]), n % 2 ? 0 : cv.height * (1 - w), Math.max(1, Math.round(k)), cv.height * w);
      }
      for (n = 0; n < ys.length; n++) {
        w = outExpo(clamp((t - 120 - Math.abs(ys[n] - cy) / cy * 380) / (T.lines - 380)));
        if (w > 0) g.fillRect(n % 2 ? 0 : cv.width * (1 - w), px(ys[n]), cv.width * w, Math.max(1, Math.round(k)));
      }
      /* the frame: from two squares to the whole window, its corners marked as a design tool marks a selection */
      f = inOut(clamp((t - T.frame0) / T.frame));
      var fw = 2 * c + (W - 2 - 2 * c) * f, fh = 2 * c + (H - 2 - 2 * c) * f, fx = cx - fw / 2, fy = cy - fh / 2;
      var fade = 1 - clamp((t - T.wave0) / 250);
      if (t > T.frame0 - 150 && fade > 0) {
        g.globalAlpha = clamp((t - (T.frame0 - 150)) / 150) * fade;
        g.strokeStyle = stopc; g.lineWidth = Math.max(1, Math.round(1.5 * k)); g.strokeRect(px(fx), px(fy), px(fw), px(fh));
        [[fx, fy], [fx + fw, fy], [fx, fy + fh], [fx + fw, fy + fh]].forEach(function (p) {
          var s = px(7); g.fillStyle = card; g.fillRect(px(p[0]) - s / 2, px(p[1]) - s / 2, s, s); g.strokeRect(px(p[0]) - s / 2, px(p[1]) - s / 2, s, s);
        });
        g.globalAlpha = 1;
        chip.textContent = Math.round(fw + 2 * f) + ' × ' + Math.round(fh + 2 * f);
      }
      /* the wave: a square is lit violet as the front reaches it, then it is gone and the page shows */
      if (t > T.wave0) {
        var p = (t - T.wave0) / T.wave, q, left = 0;
        for (n = 0; n < cells.length; n++) {
          q = (p - cells[n].t) / 0.14;
          if (q <= 0) { left++; continue; }
          g.clearRect(cells[n].x, cells[n].y, cells[n].w, cells[n].h);
          if (q < 1) { left++; g.fillStyle = 'rgba(' + acc + ',' + (0.42 * (1 - q)).toFixed(3) + ')'; g.fillRect(cells[n].x, cells[n].y, cells[n].w, cells[n].h); }
        }
        if (!left) { end(); return; }
      }
    };
    run.tween(60000, draw);                                                 /* one loop; the run stops it when the last square has gone */
    run.at(T.frame0, function () { o.classList.add('on'); });
    run.at(T.wave0 - 60, function () { o.classList.add('out'); reveal(); });
  };

  function play(name) {
    if (name === 'a' || !V[name]) { load(); return null; }
    if (live) live.finish(true);
    var o = el('div', 'intro intro-' + name), run = Run(o), over = false, shown = false;
    o.setAttribute('aria-hidden', 'true');
    var reveal = function () { if (shown) return; shown = true; r.classList.remove('intro-wait'); d.dispatchEvent(new CustomEvent('intro:reveal')); };
    var finish = function (now) {
      if (over) return; over = true; run.stop(); reveal();
      removeEventListener('keydown', skip, true); removeEventListener('wheel', skip, true);
      var gone = function () { if (o.parentNode) o.parentNode.removeChild(o); r.classList.remove('intro-hold', 'intro-live'); if (live && live.o === o) live = null; d.dispatchEvent(new CustomEvent('intro:done')); };
      if (now === true) gone(); else if (now === 'skip') { o.classList.add('skip'); setTimeout(gone, 260); } else gone();
    };
    var skip = function (e) { if (e && e.type === 'keydown' && (e.metaKey || e.ctrlKey || e.altKey)) return; finish('skip'); };
    o.addEventListener('pointerdown', skip); addEventListener('keydown', skip, true); addEventListener('wheel', skip, { capture: true, passive: true });
    live = { o: o, finish: finish };
    r.classList.add('intro-wait');
    d.body.appendChild(o); r.classList.add('intro-live');
    V[name](run, reveal, function () { finish(); });
    return o;
  }

  window.Intro = { play: play, names: ['a', 'b', 'c'] };

  /* the page asked for one (the script in its head set data-intro before the first paint): wait a moment for the
     headline's font, so the type does not change under the intro, then play */
  var want = r.getAttribute('data-intro');
  if (want === 'a' && r.classList.contains('intro-load')) load();
  else if (want && r.classList.contains('intro-hold')) {
    var go = function () { if (go.done) return; go.done = true; play(want); };
    r.classList.add('intro-wait');
    if (d.fonts && d.fonts.ready) d.fonts.ready.then(go);
    setTimeout(go, 700);
  }
})();
