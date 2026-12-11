# Zero to Offer

An interview-prep website for software engineers, built around one idea: **watch the algorithm think, then think like it in your interview.**

- **Animated lessons**: 57 step-by-step lessons from arrays to system design, with code in JavaScript, TypeScript and Java.
- **25 DSA patterns**, each with an animation you can step through, a real-world version of the problem, what should come to mind first, and a “check these five ways” routine.
- **263 coding problems** checked by real tests in the browser, with a “Think first” coach and a pattern drill.
- **Low-level design**: SOLID and 23 design patterns, with runnable code.
- **System design**: 83 concepts, a how-to-think guide and a playground with 210 designs you draw and then simulate under load.
- **JavaScript in depth** (39 chapters) and **frontend system design** (8 designs).
- **AI mock interviews** with scorecards, a **personal path** for beginners, interview-ready and senior engineers, progress tracking and site-wide search.

Live version: https://claude.ai/artifact/GWz1t1ToBAEeHCpo2Nuz8H

## Run it

```bash
npm start            # serves public/ at http://localhost:3000
```

Or just open `public/index.html` in a browser. There’s no build step for the site itself: it’s plain HTML, CSS and JavaScript.

## Project layout

```
public/                  The website. Deploy this folder as-is.
  index.html             Layout, styles, lessons, LLD/HLD views and the router
  js/                    Behaviour
    ux.js                Menus, search (/), level picker, “My path”
    dsa-viz.js           Step-by-step animation player
    dsa-think-ui.js      Pattern pages, “Think first” panel, pattern drill
    judge.js             Coding judge (built from src/judge.js)
    mock.js              AI mock interviews
    me.js                Progress page and weekly plan
    cloud.js             Sync, AI and storage helpers
    discuss.js           Discussion threads
    fe.js                Frontend system design reader
  content/               Data the pages render
    think1-4.js          The 25 pattern lessons
    probs-content.js     263 problems with tests (built)
    lld-content.js       LLD patterns and verified code (built)
    js-content.js        JavaScript handbook (built)
    hld-content.js       System design concepts, guide, 210 designs
    fe-content.js        Frontend system design
content-src/             Sources you edit, then build
  problems/              p1-p8.txt problem files + harness.js (test runner)
  lld/                   LLD examples (TS + Java) and metadata
  js-handbook/           JavaScript handbook chapters
src/judge.js             Judge source
scripts/                 Build and verification scripts
docs/                    Architecture and content-format notes
```

## Build content

Needs Python 3 and Node.js 18+.

| Command | What it does |
|---|---|
| `npm run build:problems` | Checks every problem (reference vs tests, hidden tests, brute-force cross-check on random inputs) and writes `public/content/probs-content.js` only if all pass |
| `npm run build:judge` | Rebuilds `public/js/judge.js` from `src/judge.js` and the harness |
| `npm run build:lld` | Compiles and runs every LLD example in TypeScript, JavaScript and Java (needs `tsc` and a JDK) |
| `npm run build:js-handbook` | Runs every handbook example in Node and a real browser (needs Playwright for Python) |

Pushes that touch problems are checked automatically by `.github/workflows/check.yml`.

## Features that need claude.ai

The site was first published as a claude.ai artifact, which provides `window.claude` capabilities. When the site runs anywhere else, these features switch off quietly and everything else keeps working:

- AI mock interviews and AI reviews (`sample`)
- Progress sync across devices and discussions (`db`, `user`)
- Voice input and read-aloud in mock interviews (`dictation`, `tts`)

To self-host them, replace the helpers in `public/js/cloud.js` and `public/js/discuss.js` with your own backend. See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## Deploy

`public/` is a static site. For GitHub Pages, go to **Settings → Pages → Source: GitHub Actions**; `.github/workflows/pages.yml` then deploys on every push to `main`. Any static host (Netlify, Vercel, Cloudflare Pages) works the same way: point it at `public/`.
