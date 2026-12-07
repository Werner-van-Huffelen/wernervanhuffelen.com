# The portfolio PDF

`cv/Werner-van-Huffelen-Portfolio.pdf` — landscape A4, built from the site's own
pages, so the deck cannot drift from what is published.

```bash
node tools/portfolio/build.mjs
```

Add `--html` to also write `preview.html`, the print document the PDF is made from.
Where Playwright lives outside the project, point at it:
`PLAYWRIGHT=/path/to/playwright/index.js node tools/portfolio/build.mjs`.
Needs ImageMagick's `convert` on the path.

## How it works

1. `extract.mjs` runs in the browser on `/` and on each of the five case pages and
   reads the content out of the DOM: titles, the brief and the sections that follow
   it, the facts, the numbers, the decisions, every screen and its caption. Nothing
   is copied by hand, so editing a case page and rebuilding is enough.
2. `build.mjs` lays that out as fixed 297×210&nbsp;mm pages — cover, contents, about,
   skills, then opener / brief / story / decisions / screens per case, then contact —
   and prints them with Chromium.
3. `print.css` is the site's Contrast edition on paper: the same tokens, Funnel
   Display against Inter Tight, mono capitals, the violet full stop.

Images are resized, laid on the flat colour they sit on and written as JPEG into
`.cache/` (gitignored). Chromium carries a JPEG into the PDF as it stands; it
re-encodes the site's WebP losslessly, which made the file four times larger.

The build warns on any page whose content overruns its margin and prints over the
running foot. A clean run prints nothing but the output line.

## Adding a case

Add it to `PAGES` in `extract.mjs` with its slug and the name to show. The page
needs the same shape as the others (`.chero`, `dl.cells`, `section.told`, and
whichever of `.stats`, `.decs`, `.spread`, `.gal` it has); pages are added and
dropped to fit what each case actually holds.
