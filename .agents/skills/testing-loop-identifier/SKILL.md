---
name: testing-loop-identifier
description: How to run and end-to-end test the Loop Identifier overthinking-checklist app (index.html) and its vitest suite in this repo.
---

# Testing the Loop Identifier quiz

## Run the app
The whole app is a single static file, `index.html` (inline JS, Tailwind + Google Fonts from CDN, result
images from `files.manuscdn.com`). Serve it and open in Chrome:

```bash
cd <repo root> && python3 -m http.server 8123   # then http://localhost:8123/index.html
```

Type the URL with the `http://` scheme in the omnibox — typing `localhost:8123/index.html` alone can be
treated as a Google search. CDN assets require outbound network access; if Tailwind or the
`files.manuscdn.com` images 404/are blocked, the layout/images will degrade and that is an environment
issue, not an app bug (verify with `curl -o /dev/null -w '%{http_code}' <image url>`).

## Unit tests
```bash
npm install && npm test   # vitest run, tests/quiz.test.js exercises tests/quiz-helpers.js
```
Note the helpers under `tests/` are a copy of the inline logic in `index.html` — passing unit tests do
NOT prove the shipped page works, so always also test in the browser.

## Key app behaviour to exercise (see `index.html` script block)
- `init()` shuffles all 40 statements each page load and puts 20 in `#checklist1`, 20 in `#checklist2`.
  Because of the shuffle, identify a statement's type by matching its text against the four 10-item
  lists (`Replayer`, `Anticipator`, `Perceiver`, `Looper`) defined at the top of the script.
- `toggleItem` adds/removes the `checked` class on `.checkbox-container` (white border + filled check).
- `goToPage(n)` swaps `.page.active` and calls `window.scrollTo(0,0)`; page 3 triggers `updateResults()`.
- `updateResults()` counts checked items per type, renders every type tied at the max as a dominant
  block (none if max is 0), and a breakdown of `n/10` with bar width `n*10%`.
- `restartChecklist()` clears the set and the `checked` classes but does NOT reshuffle statements.

## Useful verification tricks
- Count rendered items / remaining selections quickly:
  `document.querySelectorAll('#checklist1 .checkbox-container').length`,
  `document.querySelectorAll('.checkbox-container.checked').length`.
- Confirm result images actually loaded (not broken):
  `[...document.querySelectorAll('#dominant-results img')].map(i=>i.naturalWidth)` — 0 means broken.
- Pick a small deliberate selection (e.g. 3 of one type + 1 of another) so the breakdown numbers can be
  checked to sum exactly to the number of clicks; a 2-2 selection is the easiest way to force a tie.
- Buttons are at the bottom of long pages — press `End` before clicking Next / See Results.

## Known cosmetic issues (baseline, present on main)
- Stray `</p>` inside the dominant-result template and `min-h-screen;` (invalid CSS) in `.page`.
- Results heading always reads "Your Dominant Pattern" even when nothing is selected and no type block
  is rendered.

## Devin Secrets Needed
None — fully local static app.
