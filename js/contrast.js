/* Contrast · the one script: reveals, the scroll-led effects, the counters and the screens that step
   through their states. Everything here is decoration: without it, or for a visitor who asked for less motion,
   the page reads the same. */
(function () {
  var d = document, reduce = false;
  try { reduce = matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { /* keep moving */ }
  var $ = function (s, c) { return [].slice.call((c || d).querySelectorAll(s)); };
  var clamp = function (v) { return v < 0 ? 0 : v > 1 ? 1 : v; };

  /* 1. reveal once, when a block comes into view */
  var watched = $('[data-in], .stage, .cells, .marq, .xp');
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
    }, { threshold: 0.1, rootMargin: '0px 0px -5% 0px' });
    watched.forEach(function (el) { io.observe(el); });
  } else watched.forEach(function (el) { el.classList.add('in'); });

  /* 2. (Berlin's time in the nav: taken out 2026-11-15, Werner: "feels a bit gimmicky") */

  /* 2a. light and dark (2026-11-15, Werner: "create a dark mode version"). The page follows the system's setting until
     the nav's button is pressed; the pick is kept for later visits (the script in the head applies it before the first
     paint). Where the browser can, the switch is the hero's wave (Werner, later that day: "the ripple effect from the
     hero when you switch"): the new colours arrive square by square on the hero's grid, from the button outwards,
     with a soft light at the front (css: html.theming, .tw). It was a plain circle at first. The band of lit squares
     that ran behind the front, each outlined and fading over six squares, is gone since 2026-11-18 (Werner: "on
     swapping from light to dark mode, the are traces of lines on the screen that fade away after a short time, please
     remove these") */
  (function () {
    var btn = d.querySelector('.mode'), r = d.documentElement, mq = null;
    if (!btn) return;
    try { mq = matchMedia('(prefers-color-scheme: dark)'); } catch (e) { /* no system setting: light */ }
    var dark = function () { var t = r.getAttribute('data-theme'); return t ? t === 'dark' : !!(mq && mq.matches); };
    var sync = function () {
      var on = dark();
      btn.setAttribute('aria-pressed', on ? 'true' : 'false');
      $('meta[name="theme-color"]').forEach(function (m) { m.content = on ? '#100e14' : '#f1f0f3'; });
    };
    sync();
    if (mq && mq.addEventListener) mq.addEventListener('change', sync);
    /* the grid the wave runs on: the hero's own where there is one (its squares and lines, so the wave lands on them),
       otherwise the same squares (1/32 of the width between the margins, 1/16 on a phone) from the left margin */
    var lattice = function () {
      var g = d.querySelector('.cx-1 .grid'), W = r.clientWidth, s, gr, m, sc, cs;
      if (g) {
        sc = g.closest('.cx-1'); cs = getComputedStyle(sc); gr = g.getBoundingClientRect(); m = parseFloat(cs.paddingLeft);
        s = (sc.getBoundingClientRect().width - m - parseFloat(cs.paddingRight)) / (parseFloat(cs.getPropertyValue('--cols')) || 32);   /* as js/heroes.js measures it */
        if (s > 0) return { c: s, x0: gr.left + m, y0: gr.top + (parseFloat(cs.getPropertyValue('--gh')) || 1200) };   /* --gh: the timeline's depth in the grid, more on the largest screens (css/heroes-c.css) */
      }
      m = parseFloat(getComputedStyle(d.querySelector('.foot') || d.body).paddingLeft) || 16;
      s = (W - 2 * m) / (W <= 760 ? 16 : 32);
      return { c: s, x0: m, y0: -(scrollY % s) };
    };
    var DUR = 1200, DEEP = 6, wave = 0;   /* 1200ms, half the speed of 600 (2026-11-18, Werner: "The dark/light mode interaction still feels too fast can you reduce it in half"); 600 since 2026-11-17 ("too fast, can you reduce the speed to 600ms"); it was 400 after Juno's brief, 1150 before */                                     /* the switch's length (ms), and the lit band's depth in squares */
    var ease = function (t) { return 1 - (1 - t) * (1 - t); };
    btn.addEventListener('click', function () {
      var to = dark() ? 'light' : 'dark', me = ++wave, cv = null;
      var apply = function () {
        r.setAttribute('data-theme', to); try { localStorage.setItem('theme', to); } catch (e) { /* not kept */ } sync();
        if (cv) d.body.appendChild(cv);
      };
      if (reduce || !d.startViewTransition) { apply(); return; }
      var L = lattice(), c = L.c, W = r.clientWidth, H = innerHeight, b = btn.getBoundingClientRect();
      var ox = b.left + b.width / 2, oy = b.top + b.height / 2, B = DEEP * c;
      var far = Math.sqrt(Math.pow(Math.max(ox, W - ox), 2) + Math.pow(Math.max(oy, H - oy), 2)) + c, end = far + B;
      var j0 = Math.floor(-L.y0 / c) - 1, j1 = Math.ceil((H - L.y0) / c);
      /* what has turned at reach R: on each row of squares, the run whose middles are within R of the button (one run a
         row, as a circle crosses a row once). The rows with a run follow one another (the widest at the button's row), so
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
      var frames = [], n = Math.ceil(DUR / 16), k;
      for (k = 0; k <= n; k++) frames.push({ offset: k / n, clipPath: turned(ease(k / n) * end), easing: 'step-end' });
      /* the light at the front: a soft glow of the new accent, deepest just behind the front, over the band's depth
         (DEEP squares); no squares or lines of its own */
      cv = d.createElement('canvas');
      var cx = cv.getContext && cv.getContext('2d'), dpr = Math.min(window.devicePixelRatio || 1, 2);
      cv.className = 'tw'; cv.setAttribute('aria-hidden', 'true');
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); cv.style.width = W + 'px'; cv.style.height = H + 'px';
      var t0 = 0, drop = function () { if (cv.parentNode) cv.parentNode.removeChild(cv); }, acc = '', A = function (a) { return 'rgba(' + acc + ',' + a + ')'; };
      var draw = function (now) {
        if (me !== wave || !cx) { drop(); return; }
        if (!t0) { t0 = now; acc = getComputedStyle(r).getPropertyValue('--acc').trim() || '124,107,255'; }   /* the new colours' accent: lime into dark, violet into light */
        var t = Math.min(1, (now - t0) / DUR), R = ease(t) * end, g;
        cx.setTransform(dpr, 0, 0, dpr, 0, 0); cx.clearRect(0, 0, W, H);
        g = cx.createRadialGradient(ox, oy, Math.max(0, R - B), ox, oy, R + c);
        g.addColorStop(0, A('0')); g.addColorStop(0.74, A('.16')); g.addColorStop(1, A('0'));
        cx.fillStyle = g; cx.fillRect(0, 0, W, H);
        if (t < 1) requestAnimationFrame(draw); else drop();
      };
      r.classList.add('theming');
      var vt = d.startViewTransition(apply);
      vt.ready.then(function () {
        r.animate(frames, { duration: DUR, pseudoElement: '::view-transition-new(root)' });
        requestAnimationFrame(draw);
      }).catch(function () { drop(); /* skipped: the colours have changed anyway */ });
      var done = function () { if (me === wave) r.classList.remove('theming'); drop(); };
      vt.finished.then(done, done);
    });
  })();

  /* 3. led by the scroll: the nav shrinks, covered cards step back (the statement that filled in word by word comes in whole since 2026-11-16),
        the service nearest the middle of the screen lights up, the footer name rises */
  var nav = d.querySelector('.nav'), fills = $('[data-fill]'), cards = $('.card'), rows = $('.svc>li'), mark = d.querySelector('.mark');
  var queued = false, first = true;
  /* a case page's back button and the round one beside the nav (2026-11-16, Werner: "move the back button next to the
     (sticky) menu bar", then "make sure the menu bar decreases the size as soon as it is aligned with the back button to
     make it a smooth transition"). Where the round one is shown (not on a phone), the pill no longer shrinks at a set
     120px: it shrinks the moment the page's back button comes up to it, and in that same moment the button lifts into
     the round one: the round one starts where the button is, at its size, and glides to its place beside the pill as
     the pill shrinks (the same .35s and curve, so it rides the pill's edge). Scrolling back, they cross-fade */
  var own = d.querySelector('.ctop .back'), dock = d.querySelector('.nav-back'), docked = false;
  if (dock) dock.addEventListener('transitionend', function (e) { if (e.propertyName === 'transform') dock.classList.remove('flip'); });
  function dockBack(on, still) {
    docked = on;
    if (on && !still && !reduce) {
      var g = own.querySelector('.go') || own, o = g.getBoundingClientRect();
      if (o.bottom > 0 && o.top < innerHeight) {
        dock.style.transition = 'none'; dock.style.transform = 'none';
        var b = dock.getBoundingClientRect();
        dock.style.transform = 'translate(' + (o.left + o.width / 2 - b.left - b.width / 2).toFixed(1) + 'px,' + (o.top + o.height / 2 - b.top - b.height / 2).toFixed(1) + 'px) scale(' + (o.width / b.width).toFixed(3) + ')';
        void dock.offsetWidth;
        dock.style.transition = ''; dock.classList.add('flip'); dock.style.transform = '';
      }
    } else dock.classList.remove('flip');
    own.classList.toggle('is-docked', on);
    nav.classList.toggle('has-back', on);
  }
  function frame() {
    queued = false;
    var vh = innerHeight;
    if (nav) {
      var small = scrollY > 120;
      if (own && dock && getComputedStyle(dock).display !== 'none') {
        small = own.getBoundingClientRect().top <= nav.getBoundingClientRect().bottom + 8;
        if (small !== docked) dockBack(small, first);
      } else if (docked) dockBack(false, true);
      if (!small && nav.classList.contains('is-small')) nav.classList.add('grown');   /* css: the surname fades back in */
      nav.classList.toggle('is-small', small);
      first = false;
    }
    fills.forEach(function (el) {
      var r = el.getBoundingClientRect(), ws = el._w || (el._w = $('.w', el));
      var n = reduce ? ws.length : Math.round(clamp((vh * 0.88 - r.top) / (vh * 0.42 + r.height * 0.7)) * ws.length);
      ws.forEach(function (w, i) { w.classList.toggle('on', i < n); });
    });
    if (!reduce) cards.forEach(function (c, i) {
      var nx = cards[i + 1]; if (!nx) return;
      var a = c.getBoundingClientRect(), b = nx.getBoundingClientRect();
      c.style.setProperty('--c', clamp(1 - (b.top - a.top) / a.height).toFixed(3));
    });
    if (rows.length) {
      var best = null, bd = 1e9, open = false;
      rows.forEach(function (r) { var b = r.getBoundingClientRect(), dist = Math.abs(b.top + b.height / 2 - vh * 0.5); if (dist < bd) { bd = dist; best = r; } if (r.classList.contains('is-open')) open = true; });
      rows.forEach(function (r) { r.classList.toggle('is-lit', !open && r === best && bd < vh * 0.42); });   /* an open skill is the lit one */
    }
    if (mark && !reduce) { var m = mark.parentNode.getBoundingClientRect(); mark.style.setProperty('--f', clamp((vh - m.top) / m.height).toFixed(3)); }   /* the footer's own box: the name's moves with it */
  }
  function onScroll() { if (!queued) { queued = true; requestAnimationFrame(frame); } }
  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('resize', onScroll);
  frame();

  /* 3a. the stack: a card's own height, for the one taller than the window (css: it then sticks by its foot) */
  if ('ResizeObserver' in window) {
    var tall = new ResizeObserver(function (es) { es.forEach(function (e) { e.target.style.setProperty('--h', e.target.offsetHeight + 'px'); }); });
    cards.forEach(function (c) { tall.observe(c); });
  }

  /* 3b. skills: one open at a time, all start closed. With a mouse a row opens when the pointer has rested on it for a
        moment (2026-11-15, Werner: "expand on hover"), and stays open until another one is entered: leaving the list
        does not close it, so text being read does not vanish. A tap opens or closes a row as before, and so does the
        keyboard. A mouse click only opens: it does not undo what the hover has just done. While rows are moving (the
        others slide as one closes and one opens) the pointer is ignored, so they cannot set one another off. */
  /* (2026-11-16, Werner: "increase the speed on the skills section hover interaction, it doesn't expand instantly on
     hover"): the rest before a row opens is 60ms (was 140), the rows move in .3s (css; was .6s) and the pointer is ignored
     for that long (was .75s); when that time is up, the row under a resting pointer opens without waiting for it to move */
  var canHover = false, quiet = 0, REST = 60, QUIET = 320, after = 0;
  try { canHover = matchMedia('(hover: hover) and (pointer: fine)').matches; } catch (e) { /* touch only */ }
  function openRow(li, open) {
    rows.forEach(function (o) {
      var on = o === li && open, h = o.querySelector('.head');
      o.classList.toggle('is-open', on); if (h) h.setAttribute('aria-expanded', String(on));
    });
    quiet = Date.now() + QUIET;
    frame();
    if (canHover) { clearTimeout(after); after = setTimeout(function () { var o = rows.filter(function (x) { return x.matches(':hover'); })[0]; if (o && !o.classList.contains('is-open')) openRow(o, true); }, QUIET + 10); }
  }
  rows.forEach(function (li) {
    var b = li.querySelector('.head'), wait = 0;
    if (!b) return;
    b.addEventListener('click', function (e) {
      if (canHover && e.detail > 0) { if (!li.classList.contains('is-open')) openRow(li, true); return; }
      openRow(li, !li.classList.contains('is-open'));
    });
    if (!canHover) return;
    li.addEventListener('pointermove', function (e) {
      if (e.pointerType !== 'mouse' || wait || li.classList.contains('is-open') || Date.now() < quiet) return;
      wait = setTimeout(function () { wait = 0; if (Date.now() >= quiet && li.matches(':hover')) openRow(li, true); }, REST);
    });
    li.addEventListener('pointerleave', function () { clearTimeout(wait); wait = 0; });
  });

  /* 3c. about: the bio's box is as many grid squares tall as its text needs, so that the rules around it fall on the
        grid's lines (css: --n; a square is 1/32 of the content width). Measured at its natural height, then rounded up. */
  $('.about').forEach(function (a) {
    var bio = a.querySelector('.bio'), queued = false;
    if (!bio) return;
    function snap() {
      queued = false;
      if (innerWidth < 900) { bio.style.removeProperty('--n'); return; }
      var cs = getComputedStyle(a), c = (a.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight)) / 32;
      if (!(c > 0)) return;
      bio.style.setProperty('--n', '0'); bio.style.alignSelf = 'start';
      var n = Math.ceil(bio.offsetHeight / c - 0.02);
      bio.style.alignSelf = ''; bio.style.setProperty('--n', String(n));
    }
    /* the bio's first line on the same baseline as the first fact beside it (2026-11-16, Werner: "make sure the body text
       on the about me section is top aligned with the text on the left of it instead of center aligned"): the value
       ("Berlin"), or the label above it where a fact stands as two lines (below 1000px). Its top padding takes the
       difference; the box keeps its whole squares, so the box is snapped again after */
    var facts = a.querySelector('.facts');
    function baseline(el) {                                                 /* where its first line sits, without the reveal's offset */
      var m = d.createElement('span'), host = el.closest('[data-in]'), ty = 0;
      m.style.cssText = 'display:inline-block;width:0;height:0;vertical-align:baseline';
      el.insertBefore(m, el.firstChild);
      var y = m.getBoundingClientRect().top; el.removeChild(m);
      try { ty = host ? new DOMMatrix(getComputedStyle(host).transform).m42 : 0; } catch (e) { ty = 0; }
      return y - ty;
    }
    function align() {
      bio.style.paddingTop = '';
      var row = facts && facts.querySelector('div'), dt = row && row.querySelector('dt'), dd = row && row.querySelector('dd');
      if (innerWidth < 900 || !dt || !dd) return;
      var ref = dd.getBoundingClientRect().top >= dt.getBoundingClientRect().bottom - 1 ? dt : dd;   /* stacked: the label is the first line */
      var pt = parseFloat(getComputedStyle(bio).paddingTop) || 0;
      bio.style.paddingTop = Math.max(0, pt + baseline(ref) - baseline(bio)).toFixed(2) + 'px';
    }
    function layout() { snap(); align(); snap(); align(); }
    var later = function () { if (!queued) { queued = true; requestAnimationFrame(layout); } };
    layout(); addEventListener('resize', later);
    if (d.fonts && d.fonts.ready) d.fonts.ready.then(layout);
  });

  /* 4. numbers count up to their value */
  $('[data-count]').forEach(function (el) {
    var to = +el.getAttribute('data-count');
    if (reduce || !('IntersectionObserver' in window)) return;
    el.textContent = '0';
    new IntersectionObserver(function (es, o) {
      if (!es[0].isIntersecting) return;
      o.disconnect();
      var t0 = performance.now(), dur = 1300;
      (function step(t) { var p = clamp((t - t0) / dur), e = 1 - Math.pow(1 - p, 4); el.textContent = Math.round(to * e); if (p < 1) requestAnimationFrame(step); })(t0);
    }, { threshold: 0.6 }).observe(el);
  });

  /* 5. a screen fades in when it arrives; a cell with several states steps through them while in view, and its
        caption lets you pick one (which stops the stepping) */
  $('.frame img').forEach(function (img) {
    if (img.complete) return;
    var done = function () { img.classList.remove('is-loading'); };
    img.classList.add('is-loading'); img.addEventListener('load', done); img.addEventListener('error', done);
  });
  /* (the titles were fitted here, each to its own width: first the case pages', then the cards'. Since 2026-11-16 the
     css sizes both: a case's title on the 8px grid, and the cards' titles one size for all five, a share of the card's
     text width, so they match at every width and wrap across the whole of it. Werner: "make sure the titles on the
     project cards are the same size on all breakpoints, make sure they fill the fullwidth of the card") */

  /* a case page's back button (2026-11-15): opened from the homepage, it goes back in the history, so the homepage is
     where it was left; otherwise (a link from outside, or from another case) it follows its link to the case's card */
  $('.back, .nav-back').forEach(function (a) {
    a.addEventListener('click', function (e) {
      var r = null;
      try { r = d.referrer ? new URL(d.referrer) : null; } catch (x) { r = null; }
      if (r && r.origin === location.origin && /(\/|index\.html)$/.test(r.pathname) && history.length > 1) { e.preventDefault(); history.back(); }
    });
  });
  /* the Bandcamp card's reel (2026-11-16, Werner: "add this product reel on the bandcamp player project card instead of
     the image"). Nothing is fetched until the card is on the screen; then it plays from its still's moment (data-t0),
     loops between data-from and data-to (past the video's own fade in and out) and pauses once the card has gone. With
     reduced motion or data saving it is never loaded: the still stays */
  $('.cshot video[data-src]').forEach(function (v) {
    var save = false;
    try { save = !!(navigator.connection && navigator.connection.saveData); } catch (e) { /* unknown: play */ }
    if (reduce || save || !('IntersectionObserver' in window)) return;
    var from = parseFloat(v.getAttribute('data-from')) || 0, to = parseFloat(v.getAttribute('data-to')) || 0, started = false;
    var rate = parseFloat(v.getAttribute('data-rate')) || 1;   /* its speed (data-rate: GALVANY's plays at half, 2026-11-17); the default as well, which loading the file resets the speed to */
    v.defaultPlaybackRate = rate; v.playbackRate = rate;
    /* data-wide (Bandcamp's, 2026-11-17, Werner: "only zoom out when the player is out of view, keep the zoomed in version
       of the player as is"): the stretches, from:to in seconds, where the reel pulls back to the whole Bandcamp page and
       the player sits at its edge. The reel fills its panel (--cover: how far the whole frame is grown to fill it, set
       here as the panel's size changes) and shrinks to the whole frame (.is-wide) for those stretches only */
    var wide = (v.getAttribute('data-wide') || '').split(',').filter(Boolean).map(function (w) { return w.split(':').map(parseFloat); });
    var side = function () {}, crop = parseFloat(v.getAttribute('data-crop')) || 0, last = 0, ws = 1, wx = '';
    if (wide.length) {
      var box = v.closest('.cshot');
      var fit = function () {
        var r = box.getBoundingClientRect(), W = parseFloat(box.style.getPropertyValue('--w')) || 16, H = parseFloat(box.style.getPropertyValue('--h')) || 9;
        if (!r.width || !r.height) return;
        var cw = Math.min(r.width, r.height * W / H), ch = cw * H / W, cover = Math.max(r.width / cw, r.height / ch);
        /* the close-up a little short of filling the panel (2026-11-18, Werner: "zoom in a little bit less, so it doesnt
           look to pixelated on large screens"): 85% of the fill, and never more than 0.9 of a CSS pixel per pixel of the
           video, so a tall window doesn't blow it up further (the fill follows the panel's height: at 2560 by 1440 it was
           1.07, twice that on a Retina screen; 0.8 brought the frame's edge, a sliver of the Bandcamp page, into the
           panel); never smaller than the whole frame. What it leaves of the panel above and below is the panel's black,
           the reel's own, the frame's edges fading into it (css). The still takes the same size (css: .sized) */
        cover = Math.max(1, Math.min(cover * 0.85, 0.9 * W / cw));
        box.style.setProperty('--cover', cover.toFixed(4)); box.classList.add('sized');
        /* --ws: how far it stays grown in a wide shot: the frame's left (data-crop, a share of its width: margin and
           Bandcamp's own header) may go, its right edge stays on the panel's; never so far that the top or bottom go */
        ws = Math.max(1, Math.min(1 / (1 - crop), r.height / ch, cover));
        box.style.setProperty('--ws', ws.toFixed(4));
      };
      fit();
      if ('ResizeObserver' in window) new ResizeObserver(fit).observe(box); else window.addEventListener('resize', fit);
      side = function () {
        var t = v.currentTime, hit = wide.filter(function (w) { return t >= w[0] && t < w[1]; })[0], on = !!hit;
        /* a stretch's third number moves the frame left (-) or right, in % of the panel, where its left is cut (ws > 1):
           Bandcamp's last wide shot, whose player ended almost on the panel's edge (2026-11-17, Werner: "shift the video a
           bit more to the left on the last screen") */
        var x = hit && hit[2] && ws > 1 ? hit[2] + '%' : '0%';
        if (x !== wx) { v.style.setProperty('--wx', x); wx = x; }
        /* back at the start (the loop, through the reel's own fade to black and back): the zoom changes at once, in the
           dark, instead of growing over the next close-up (2026-11-17, Werner: "the last zoom out ... feels a bit janky") */
        if (t < last - 1 && on !== v.classList.contains('is-wide')) {
          v.classList.add('snap'); v.classList.toggle('is-wide', on); void v.offsetWidth;
          requestAnimationFrame(function () { v.classList.remove('snap'); });
        } else v.classList.toggle('is-wide', on);
        last = t;
      };
    }
    var loop = function () { if (to && v.currentTime >= to) v.currentTime = from; side(); };
    /* data-bar (GALVANY's, 2026-11-17, Werner: "on the os portal when you zoom into the content part of the apple bar is
       visible (top beige part) can you hide this part (or zoom in slightly more) so it is cut off"): moments and how much
       of the frame's top to cut, "seconds:share", in between drawn as a straight line. Where the reel fills the frame with
       the app, the window's title bar runs across its top; the cut follows it (it grows as the camera moves in, shrinks as
       the bar slides out); the box's top edge comes down by as much (css: --ct). Read every frame while it plays */
    var bar = (v.getAttribute('data-bar') || '').trim().split(/\s+/).filter(Boolean).map(function (k) { return k.split(':').map(parseFloat); });
    if (bar.length) {
      var ct = -1, cut = function () {
        var t = v.currentTime, f = 0, i;
        for (i = 1; i < bar.length; i++) if (t >= bar[i - 1][0] && t < bar[i][0]) { f = bar[i - 1][1] + (bar[i][1] - bar[i - 1][1]) * (t - bar[i - 1][0]) / (bar[i][0] - bar[i - 1][0]); break; }
        if (Math.abs(f - ct) > 0.0003) { v.style.setProperty('--ct', f.toFixed(4)); ct = f; }
      };
      var raf = 0, tick = function () { cut(); raf = v.paused ? 0 : requestAnimationFrame(tick); };
      v.addEventListener('play', function () { if (!raf) raf = requestAnimationFrame(tick); });
      v.addEventListener('seeked', cut); v.addEventListener('timeupdate', cut);
    }
    v.addEventListener('timeupdate', loop);
    if (v.requestVideoFrameCallback) { var each = function () { loop(); v.requestVideoFrameCallback(each); }; v.requestVideoFrameCallback(each); }
    v.addEventListener('ended', function () { v.currentTime = from; v.play().catch(function () {}); });
    v.addEventListener('loadedmetadata', function () { v.currentTime = parseFloat(v.getAttribute('data-t0')) || 0; }, { once: true });   /* a seek before the file is known is lost (Chrome) */
    v.addEventListener('timeupdate', function () { if (!v.seeking && v.currentTime > from && !v.paused) v.classList.add('is-on'); });   /* shown once it plays past its fade, over its still */
    /* only once a quarter of the picture is on the screen (2026-11-17: with 300px to spare, a phone fetched the GALVANY
       reel, 24.6 MB, as the homepage opened, its card starting 200px below the screen); paused again below that */
    new IntersectionObserver(function (es) {
      if (es[es.length - 1].intersectionRatio >= 0.25) {
        if (!started) { started = true; v.src = v.getAttribute('data-src'); }
        var p = v.play(); if (p && p.catch) p.catch(function () { /* not allowed to play: the still stays */ });
      } else if (started) v.pause();
    }, { threshold: [0, 0.25] }).observe(v.closest('.cshot'));
  });
  /* a card's cover comes in when the card does (css: .f-cover.in) */
  var covers = $('.f-cover');
  if ('IntersectionObserver' in window) {
    var cio = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); cio.unobserve(e.target); } });
    }, { threshold: 0.45 });
    covers.forEach(function (c) { cio.observe(c); });
  } else covers.forEach(function (c) { c.classList.add('in'); });
  var HOLD = 3000;
  $('[data-flip]').forEach(function (el, n) {
    var frames = $('.frame', el), picks = $('.cap [data-i]', el), step = el.querySelector('.cap [data-step]');
    var i = 0, timer = 0, seen = false, held = false, hold = HOLD;
    function show(k) {
      i = (k + frames.length) % frames.length;
      frames.forEach(function (f, j) { f.classList.toggle('is-on', j === i); });
      picks.forEach(function (b, j) { b.setAttribute('aria-pressed', String(j === i)); });
      if (step) step.textContent = (i + 1) + ' / ' + frames.length;
      alignCap(el);
    }
    function tick() { var img = frames[(i + 1) % frames.length].querySelector('img'); if (!img || img.complete) show(i + 1); }
    function stop() { clearTimeout(timer); timer = 0; }
    function play() {
      if (reduce || held || timer || !seen || d.hidden) return;
      timer = setTimeout(function next() { tick(); timer = setTimeout(next, hold); }, Math.max(700, hold - 900) + (n % 3) * (hold / 5));
    }
    picks.forEach(function (b, j) { b.addEventListener('click', function () { held = true; stop(); show(j); }); });
    if (step) step.addEventListener('click', function () { held = true; stop(); show(i + 1); });
    if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { seen = es[es.length - 1].isIntersecting; if (seen) play(); else stop(); }, { threshold: 0.4 }).observe(el);
    d.addEventListener('visibilitychange', function () { if (d.hidden) stop(); else play(); });
  });

  /* a screen's caption starts where the screen does (2026-11-16, Werner, a screenshot of Affinidi's More screens: "the
     text should be aligned with the screens/images"). A screen sits in the middle of its frame, which has a fixed
     shape, so a narrower one starts further in than the frame; the caption takes that difference as its left padding.
     Measured on the screen that shows (a stepping one changes it), when it has loaded and when the window changes */
  function alignCap(fig) {
    var cap = fig.querySelector('.cap'), img = fig.querySelector('.frame.is-on img') || fig.querySelector('.frame img');
    if (!cap || !img || !img.offsetWidth || !cap.offsetWidth) return;   /* not a hidden caption (the decisions') */
    cap.style.paddingLeft = '';
    var dx = img.getBoundingClientRect().left - cap.getBoundingClientRect().left;
    if (dx > 0.5) cap.style.paddingLeft = dx.toFixed(1) + 'px';
  }
  var caps = $('figure.shot').filter(function (f) { return f.querySelector('.cap') && f.querySelector('.frame img'); });
  caps.forEach(function (f) {
    alignCap(f);
    $('.frame img', f).forEach(function (im) { if (!im.complete) im.addEventListener('load', function () { alignCap(f); }); });
  });
  var capQueued = false;
  addEventListener('resize', function () { if (capQueued) return; capQueued = true; requestAnimationFrame(function () { capQueued = false; caps.forEach(alignCap); }); });
  if (d.fonts && d.fonts.ready) d.fonts.ready.then(function () { caps.forEach(alignCap); });

  /* A case page's pictures open large (2026-11-15, Werner: "enlarge the images on the case study pages when you click
     on them, lightbox type view"). Every screen on the page (the cover, the screens up top, the decisions' pictures,
     More screens) is a button; it opens the picture at its full size in a dark layer, with its caption. The arrows
     (and the arrow keys) step through all the page's pictures, the states of a stepping screen included; Esc, the
     cross or a click beside the picture closes it. It shows the smaller copy at once and swaps in the full one. */
  (function () {
    if (!d.querySelector('.chero') || !window.HTMLDialogElement) return;
    var SVG = function (p) { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' + p + '"/></svg>'; };
    var items = $('main .mat img[data-full]').map(function (img) {
      var fig = img.closest('figure'), frame = img.closest('.frame'), frames = frame ? $('.frame', frame.parentNode) : [], j = frames.indexOf(frame);
      var pick = fig && j >= 0 ? fig.querySelector('.cap [data-i="' + j + '"]') : null, span = fig && fig.querySelector('.cap > span');
      var dec = img.closest('.dec'), h = dec && dec.querySelector('h3');
      var cap = (pick && pick.textContent) || (span && span.textContent) || (h && h.textContent) || '';
      return { img: img, frame: frame, mat: img.closest('.mat'), full: img.getAttribute('data-full'), bg: img.getAttribute('data-bg'), alt: img.alt, cap: cap.trim() };
    });
    if (!items.length) return;
    var box = d.createElement('dialog'), cur = -1, last = null;
    box.className = 'lb';
    box.setAttribute('aria-label', 'Enlarged picture');
    box.innerHTML = '<figure><img alt="" decoding="async"><figcaption class="mono"></figcaption></figure>' +
      '<button type="button" class="lb-x" aria-label="Close">' + SVG('M6 6l12 12M18 6L6 18') + '</button>' +
      (items.length > 1 ? '<button type="button" class="lb-p" aria-label="Previous picture">' + SVG('M20 12H4M11 5l-7 7 7 7') + '</button><button type="button" class="lb-n" aria-label="Next picture">' + SVG('M4 12h16M13 5l7 7-7 7') + '</button>' : '');
    d.body.appendChild(box);
    var im = box.querySelector('img'), fc = box.querySelector('figcaption'), count = function (k) { return items.length > 1 ? (k + 1) + ' / ' + items.length : ''; };
    /* how: 'open' zooms the picture in; a step by button fades it briefly; a step by key swaps it at once (2026-11-16,
       motion audit: every step replayed the opening's .45s zoom, keys included) */
    function show(k, how) {
      cur = (k + items.length) % items.length;
      var t = items[cur], thumb = t.img.currentSrc || '';
      im.classList.remove('lb-in', 'lb-step');
      if (how !== 'key') { void im.offsetWidth; im.classList.add(how === 'open' ? 'lb-in' : 'lb-step'); }
      im.src = thumb || t.full; im.alt = t.alt; im.style.background = t.bg || ''; im.classList.toggle('pad', !!t.bg);   /* a cut-out on its panel's colour */
      fc.textContent = [t.cap, count(cur)].filter(Boolean).join('   ');
      if (thumb && thumb.indexOf(t.full) < 0) { var f = new Image(); f.onload = function () { if (items[cur] === t) im.src = t.full; }; f.src = t.full; }
      var p = items[(cur + 1) % items.length]; if (p) { var q = new Image(); q.src = p.full; }   /* the next one, ready */
    }
    function open(k) { last = d.activeElement; d.documentElement.classList.add('lb-open'); if (!box.open) box.showModal(); show(k, 'open'); }
    /* closing fades the layer out first (css: .lb-closing, .18s), then closes the dialog (2026-11-16, motion audit: it
       vanished in one frame). The timer closes it should the animation not run */
    function close() {
      if (!box.open || box.classList.contains('lb-closing')) return;
      if (reduce) { box.close(); return; }
      var t = 0, end = function (e) { if (!e || e.target === box) done(); };
      var done = function () { clearTimeout(t); box.removeEventListener('animationend', end); box.classList.remove('lb-closing'); if (box.open) box.close(); };
      box.classList.add('lb-closing');
      box.addEventListener('animationend', end);
      t = setTimeout(done, 320);
    }
    box.addEventListener('close', function () { d.documentElement.classList.remove('lb-open'); im.removeAttribute('src'); if (last && last.focus) last.focus(); });
    box.addEventListener('click', function (e) {
      var b = e.target.closest('button');
      if (b && b.classList.contains('lb-p')) show(cur - 1, e.detail ? 'button' : 'key');   /* a button pressed with Enter or Space is a key */
      else if (b && b.classList.contains('lb-n')) show(cur + 1, e.detail ? 'button' : 'key');
      else if (b || e.target !== im) close();
    });
    box.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowRight') { e.preventDefault(); show(cur + 1, 'key'); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); show(cur - 1, 'key'); }
      else if (e.key === 'Escape') { e.preventDefault(); close(); }          /* the dialog's own Esc, made sure of */
    });
    /* each picture gets a real button laid over it (2026-11-17, Juno's brief: "convert any div/span click handlers to
       native <button> elements"; the frame itself was the button, a div with role, tabindex and its own keys). A
       stepping screen opens on the state it shows */
    var mats = [];
    items.forEach(function (t) { if (mats.indexOf(t.mat) < 0) mats.push(t.mat); });
    mats.forEach(function (m) {
      var mine = items.filter(function (t) { return t.mat === m; }), b = d.createElement('button');
      b.type = 'button'; b.className = 'enlarge';
      b.setAttribute('aria-label', 'Enlarge: ' + (mine[0].cap || mine[0].alt || 'picture'));
      b.addEventListener('click', function () { var on = mine.filter(function (t) { return !t.frame || t.frame.classList.contains('is-on'); })[0] || mine[0]; open(items.indexOf(on)); });
      m.classList.add('zoom'); m.appendChild(b);
    });
  })();

  /* The laptop covers' screens turn to face you (2026-11-15, Werner: "an interaction on the selection where the mac
     screens rotate and are seen from front entirely"). On a card with a laptop (GALVANY, Juno, ClimatePartner) the
     screen's own picture, seen from the front (assets/make-screens.mjs), lies exactly over the laptop's screen. With the
     pointer on the card it turns, corner by corner, until it faces you flat and whole, and the laptop fades back
     behind it; off the card it turns back and lies down on the laptop again. GALVANY's two screens end side by side.
     A mouse only (a tap opens the case), and not with reduced motion. */
  (function () {
    var fine = false;
    try { fine = matchMedia('(hover: hover) and (pointer: fine)').matches; } catch (e) { /* no hover */ }
    if (reduce || !fine) return;
    var BASE = 1000, TURN = 650;                                            /* the picture's own width in px, and ms for a whole turn */
    var scrolled = 0;                                                       /* when the page last scrolled (see the cards' pointermove) */
    addEventListener('scroll', function () { scrolled = Date.now(); }, { passive: true });
    function hom(w, h, quad) {                                              /* the rectangle w by h onto the quad TL, TR, BR, BL */
      var src = [[0, 0], [w, 0], [w, h], [0, h]], A = [], B = [], c, r, k, p, f, t;
      for (k = 0; k < 4; k++) { var x = src[k][0], y = src[k][1], u = quad[k][0], v = quad[k][1]; A.push([x, y, 1, 0, 0, 0, -u * x, -u * y]); B.push(u); A.push([0, 0, 0, x, y, 1, -v * x, -v * y]); B.push(v); }
      for (c = 0; c < 8; c++) {
        for (p = c, r = c + 1; r < 8; r++) if (Math.abs(A[r][c]) > Math.abs(A[p][c])) p = r;
        t = A[c]; A[c] = A[p]; A[p] = t; t = B[c]; B[c] = B[p]; B[p] = t;
        for (r = 0; r < 8; r++) if (r !== c) { f = A[r][c] / A[c][c]; for (k = c; k < 8; k++) A[r][k] -= f * A[c][k]; B[r] -= f * B[c]; }
      }
      return B.map(function (v, i) { return v / A[i][i]; }).concat(1);
    }
    function m3d(H) { return 'matrix3d(' + [H[0], H[3], 0, H[6], H[1], H[4], 0, H[7], 0, 0, 1, 0, H[2], H[5], 0, H[8]].map(function (v) { return +v.toFixed(9); }).join(',') + ')'; }
    $('.card .mat[data-screens]').forEach(function (mat) {
      var card = mat.closest('.card'), frame = mat.querySelector('.frame'), cover = frame && frame.querySelector('img'), data;
      try { data = JSON.parse(mat.getAttribute('data-screens')); } catch (e) { return; }
      if (!card || !cover) return;
      var layer = d.createElement('div'), els = [], k = 0, goal = 0, raf = 0, last = 0;
      layer.className = 'turn'; layer.setAttribute('aria-hidden', 'true'); mat.appendChild(layer);
      function make() {                                                     /* the pictures, once the card is near */
        if (els.length) return;
        els = data.s.map(function (s) { var e = d.createElement('img'); e.alt = ''; e.decoding = 'async'; e.src = s.src; e.style.width = BASE + 'px'; e.style.height = (BASE / s.ar) + 'px'; layer.appendChild(e); return e; });
      }
      if ('IntersectionObserver' in window) { var io = new IntersectionObserver(function (es) { if (es[0].isIntersecting) { make(); io.disconnect(); } }, { rootMargin: '300px' }); io.observe(mat); } else make();
      function rest(s) { var sc = cover.offsetWidth / data.cw, x0 = cover.offsetLeft, y0 = cover.offsetTop; return s.q.map(function (p) { return [x0 + p[0] * sc, y0 + p[1] * sc]; }); }
      function front(i, s) {                                                /* where it ends: centred, or side by side for two */
        var W = mat.clientWidth, H = mat.clientHeight, n = data.s.length, w, cx = W / 2, cy = H / 2;
        if (n === 1) w = Math.min(W * 0.8, H * 0.82 * s.ar);
        else { w = Math.min(W * 0.55, H * 0.72 * s.ar); cx = W * (i ? 0.69 : 0.31); cy = H * (i ? 0.56 : 0.44); }   /* a pair, the second a little in front and lower */
        var h = w / s.ar;
        return [[cx - w / 2, cy - h / 2], [cx + w / 2, cy - h / 2], [cx + w / 2, cy + h / 2], [cx - w / 2, cy + h / 2]];
      }
      function draw() {
        var e = k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;   /* in and out */
        mat.style.setProperty('--k', e.toFixed(3));
        data.s.forEach(function (s, i) {
          var a = rest(s), b = front(i, s), q = a.map(function (p, j) { return [p[0] + (b[j][0] - p[0]) * e, p[1] + (b[j][1] - p[1]) * e]; });
          els[i].style.transform = m3d(hom(BASE, BASE / s.ar, q));
          els[i].style.opacity = k > 0 ? '1' : '0';
        });
      }
      function step(t) {
        var dt = last ? Math.min(64, t - last) : 16; last = t;
        k = goal > k ? Math.min(goal, k + dt / TURN) : Math.max(goal, k - dt / TURN);
        draw();
        if (k !== goal) raf = requestAnimationFrame(step); else { raf = 0; last = 0; }
      }
      function to(g) {
        if (g && (!frame.classList.contains('in') || !els.length)) return;    /* not before the cover has come in */
        goal = g;
        if (!raf && k !== goal) raf = requestAnimationFrame(step);
      }
      /* only when the mouse is meant to be there (2026-11-16, motion audit: with the mouse resting on the page, each card
         that scrolled under it turned its screen). The pointer has to move inside the card (the browser's own move,
         sent when the page scrolls under a still pointer, has no movement) and rest there 120ms, with no scrolling
         in the last 200ms. Leaving the card turns it back, as before */
      var wait = 0;
      card.addEventListener('pointermove', function (e) {
        if (e.pointerType !== 'mouse' || goal === 1 || wait || (!e.movementX && !e.movementY) || Date.now() - scrolled < 200) return;
        wait = setTimeout(function () { wait = 0; if (card.matches(':hover') && Date.now() - scrolled >= 200) to(1); }, 120);
      });
      card.addEventListener('pointerleave', function () { clearTimeout(wait); wait = 0; to(0); });
      addEventListener('resize', function () { if (k && els.length) draw(); });
      mat._turn = function (v) { make(); goal = k = v; draw(); };       /* a still at any point of the turn (for checking it) */
    });
  })();
})();
