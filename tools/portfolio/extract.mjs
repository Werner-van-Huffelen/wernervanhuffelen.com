// Pulls the portfolio's content straight out of the site's own pages, so the PDF
// never drifts from what is published. Run through build.mjs.

export const PAGES = [
  { slug: 'galvany',        name: 'GALVANY' },
  { slug: 'juno',           name: 'Juno' },
  { slug: 'bandcamp',       name: 'Bandcamp' },
  { slug: 'climatepartner', name: 'ClimatePartner' },
  { slug: 'affinidi',       name: 'Affinidi' },
];

/* Runs inside the browser on a case page. */
export function readCase() {
  const t = (el) => (el ? el.textContent.replace(/\s+/g, ' ').trim() : '');
  const all = (root, sel) => Array.from(root.querySelectorAll(sel));

  // a <b> whose line break means "before → after". Numbers count up when the strip
  // scrolls into view, so off-screen they still read 0: data-count holds the real one.
  const stat = (el) => {
    if (el.hasAttribute('data-count')) return el.getAttribute('data-count');
    const d = document.createElement('div');
    d.innerHTML = el.innerHTML.replace(/<br\s*\/?>/gi, ' ');
    return d.textContent.replace(/\s+/g, ' ').trim();
  };

  const shot = (img) => ({
    src: img.dataset.full || img.getAttribute('src'),
    alt: img.getAttribute('alt') || '',
    w: +img.getAttribute('width') || 0,
    h: +img.getAttribute('height') || 0,
  });

  // a figure.shot can hold several frames behind one another, each with its own caption button
  const figure = (fig) => {
    const caps = all(fig, 'figcaption.cap button, figcaption.cap span').map(t);
    const bare = !!fig.querySelector('.mat.bare');
    return all(fig, '.frame img').map((img, i) => ({ ...shot(img), cap: caps[i] || '', bare }));
  };

  const crumb = all(document, '.crumb span').map(t).filter((s) => s !== '/');

  const cells = all(document, 'dl.cells > div').map((d) => ({
    k: t(d.querySelector('dt')),
    v: t(d.querySelector('dd')),
  }));

  const stats = all(document, '.stats .stat').map((s) => ({
    v: stat(s.querySelector('b')),
    k: t(s.querySelector('.mono')),
  }));

  // Brief / Process / Outcome / My role / Skills / Built with / Link …
  const told = all(document, 'section.told').map((s) => {
    const label = t(s.querySelector('.lab'));
    const tags = all(s, 'ul.tags li').map(t).filter(Boolean);
    const link = s.querySelector('a.ln');
    return {
      label,
      tags,
      link: link ? { text: t(link), href: link.getAttribute('href') } : null,
      paras: all(s, 'p:not(.lab)').map(t).filter(Boolean),
    };
  });

  const decisions = all(document, '.dec').map((d) => ({
    n: t(d.querySelector('.mono')),
    head: t(d.querySelector('h3')),
    text: t(d.querySelector('div > p:not(.mono)')),
    shots: figure(d),
  }));

  const spread = {
    main: all(document, '.spread > figure.shot').flatMap(figure),
    side: all(document, '.spread .side figure.shot').flatMap(figure),
  };

  return {
    title: t(document.querySelector('h1.big.lead')),
    kind: crumb[1] || '',
    index: crumb[0] || '',
    year: (cells.find((c) => c.k.toLowerCase() === 'year') || {}).v || '',
    wip: t(document.querySelector('.cwip p:not(.lab)')),
    cover: (() => {
      const img = document.querySelector('.ccover img');
      return img ? shot(img) : null;
    })(),
    tint: (() => {
      const p = document.querySelector('.ccover');
      if (!p) return 'mat';
      return p.classList.contains('lav') ? 'lav' : p.classList.contains('night') ? 'night' : 'mat';
    })(),
    cells, stats, told, decisions, spread,
    gallery: all(document, '.gal figure.shot').flatMap(figure),
  };
}

/* Runs inside the browser on the home page. */
export function readHome() {
  const t = (el) => (el ? el.textContent.replace(/\s+/g, ' ').trim() : '');
  const all = (root, sel) => Array.from(root.querySelectorAll(sel));

  return {
    lede: t(document.querySelector('.hx .lede')),
    say: t(document.querySelector('#about .say')),
    bio: t(document.querySelector('#about .bio')),
    facts: all(document, '#about .facts > div').map((d) => ({
      k: t(d.querySelector('dt')),
      v: t(d.querySelector('dd')),
    })),
    skills: all(document, '.svc > li').map((li) => ({
      n: t(li.querySelector('.n')),
      k: t(li.querySelector('.k')),
      v: t(li.querySelector('.v')),
      tags: all(li, 'ul.tags li').map(t).filter(Boolean),
      paras: all(li, '.txt p').map(t).filter(Boolean),
    })),
    clients: all(document, '#clients img.on-light').map((i) => ({
      src: i.getAttribute('src'),
      alt: i.getAttribute('alt') || '',
      h: +(i.getAttribute('style') || '').replace(/[^0-9]/g, '') || 32,
    })),
    xp: all(document, '.xp > li').map((li) => ({
      y: t(li.querySelector('.y')),
      k: t(li.querySelector('.k')),
      v: t(li.querySelector('.v')),
    })),
    cards: all(document, '.stack .card').map((c) => ({
      id: c.id.replace(/^p-/, ''),
      meta: t(c.querySelector('.top span:not(.n)')),
      title: t(c.querySelector('.hd .big')),
      tags: all(c, 'ul.tags li').map(t).filter(Boolean),
    })),
    contact: t(document.querySelector('#contact .big')),
  };
}
