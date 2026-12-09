/* Intro · the homepage's loading state (css/intro.css has what it is). The hero's own "Zero to shipped" animation
   is the loading state (2026-12-09, Werner: "make the Zero to shipped animation on the homepage the loading state,
   hide rest of the UI (subheader & menubar)"). Nothing is built here: while html.intro-load is set (the script in the
   page's head sets it, once a session), the nav, the hero's sentence and what follows the hero are held back and the
   hero plays, the word rolling from sketched to shipped as the dot runs the timeline. When "shipped" lands, the
   headline goes back to its own size and place and the rest fades in. A click, a key or a scroll shows it at once. */
(function () {
  var d = document, r = d.documentElement, EVENTS = ['keydown', 'wheel', 'pointerdown', 'touchmove', 'scroll'];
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
    var over = false, timer = 0, roll = d.querySelector('.cx-1 .roll>span');
    r.classList.remove('intro-set'); fit();
    if (d.fonts && d.fonts.ready) d.fonts.ready.then(function () { if (!over) fit(); });   /* the headline's font may arrive after the first measure */
    var started = function (e) { if (e.target !== roll) return; clearTimeout(timer); timer = setTimeout(finish, LAND + HOLD); };
    var finish = function () {
      if (over) return; over = true; clearTimeout(timer);
      if (roll) roll.removeEventListener('animationstart', started);
      EVENTS.forEach(function (t) { removeEventListener(t, skip, true); });
      r.classList.remove('intro-load'); r.classList.add('intro-shown');
    };
    var skip = function (e) { if (e.type === 'keydown' && (e.metaKey || e.ctrlKey || e.altKey)) return; finish(); };
    EVENTS.forEach(function (t) { addEventListener(t, skip, { capture: true, passive: true }); });
    if (roll) roll.addEventListener('animationstart', started);
    if (!roll || scrollY > 8) { finish(); return; }                         /* no hero, or the page came back scrolled down: hold nothing */
    timer = setTimeout(finish, LAND + 2500);                     /* should the hero never start: do not keep the page back */
  }

  if (r.classList.contains('intro-load')) load();
})();
