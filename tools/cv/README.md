# The CV

`cv/Werner-van-Huffelen-CV-Source.pdf` — A4, two pages, tailored for the Senior
Product Designer role at Source (sourceag.com).

```bash
node tools/cv/build.mjs
node tools/cv/build.mjs --out cv/Werner-van-Huffelen-CV-web.pdf   # somewhere else
```

Add `--html` to also write `preview.html`. Where Playwright lives outside the
project, point at it: `PLAYWRIGHT=/path/to/playwright/index.js node tools/cv/build.mjs`.

`cv/Werner-van-Huffelen-CV-web.pdf`, the one the site links to, is **not** touched by
this build. It has no source in the repo; this is a reconstruction of its design.

## The files

- `content.mjs` — everything the document says. Tailoring a CV for another role
  means editing this file and nothing else.
- `cv.css` — the site's Contrast edition on paper: the same tokens, Funnel Display
  against Inter Tight, mono capitals, the violet line and full stop.
- `build.mjs` — sets the content into two fixed A4 pages and prints them with
  Chromium. It warns about anything that overruns a page, since a fixed page
  silently clips what does not fit.

## Where things go

Page one carries the head, the ruler, the left column (personal details, selected
work, skills, tools) and the first job. Page two carries education, languages, the
rest of the jobs, the contact panel and the wordmark. `build.mjs` splits
`experience` between them with `slice`; move the cut when a job is added or grows.
