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

## The agent team

This repo ships with an AI team for Claude Code — marketing, product, UX/UI, full-stack, DevOps, sales and admin — built from the most-starred open-source agent and skill collections. See [.claude/TEAM.md](.claude/TEAM.md).

## Run it

Needs **Node.js 22.12+**. There are no npm packages to install.

```bash
cp .env.example .env   # fill in what you need; everything is optional for local use
npm start              # website + API at http://localhost:3000
npm test               # end-to-end server tests
```

Without an Anthropic key the AI features stay off. Without an email key, password-reset emails are printed in the terminal.

## Project layout

```
public/                  The website (served by the server, or by any static host)
  index.html             Layout, styles, lessons, LLD/HLD views and the router
  js/                    Behaviour
    cloud.js             Accounts, progress sync, AI and voice helpers (talks to /api)
    account.js           Sign-in dialog, account menu, account settings, admin page
    ux.js                Menus, search (/), level picker, “My path”
    dsa-viz.js           Step-by-step animation player
    dsa-think-ui.js      Pattern pages, “Think first” panel, pattern drill
    judge.js             Coding judge (built from src/judge.js)
    mock.js, me.js       AI mock interviews; progress page and weekly plan
    discuss.js, fe.js    Discussions; frontend system design reader
  content/               Lessons, problems, LLD, HLD and handbook data
  privacy.html, terms.html, og.png, favicon.svg, site.webmanifest
server/                  Node.js backend, no dependencies (see docs/ARCHITECTURE.md)
content-src/             Sources you edit, then build (problems, LLD examples, JS handbook)
src/judge.js             Judge source
scripts/                 Build and verification scripts
docs/                    Architecture, deployment, content format, roadmap
Dockerfile, .env.example
```

## Build content

Needs Python 3 and Node.js 22+.

| Command | What it does |
|---|---|
| `npm run build:problems` | Checks every problem (reference vs tests, hidden tests, brute-force cross-check on random inputs) and writes `public/content/probs-content.js` only if all pass |
| `npm run build:judge` | Rebuilds `public/js/judge.js` from `src/judge.js` and the harness |
| `npm run build:lld` | Compiles and runs every LLD example in TypeScript, JavaScript and Java (needs `tsc` and a JDK) |
| `npm run build:js-handbook` | Runs every handbook example in Node and a real browser (needs Playwright for Python) |

Every push runs the server tests and the problem checks (`.github/workflows/check.yml`).

## Deploy

See **[docs/DEPLOY.md](docs/DEPLOY.md)**: Railway, Fly.io or your own VPS, with the domain, email, AI key, backups and a launch checklist. What to build next (Razorpay payments, Google sign-in, SEO per page, more judge languages) is in **[docs/ROADMAP.md](docs/ROADMAP.md)**.

## Accounts and AI

With an account, users get AI mock interviews and reviews (daily limits per user), progress saved across devices, and discussions. Without one, everything else works and progress stays in the browser. The same frontend also still runs as a claude.ai artifact, where the platform provides those features instead.
