# Architecture

Zero to Offer has two halves:

- **The website** (`public/`): a single-page site with no framework and no bundler. `public/index.html` loads plain scripts in order, and a small hash router shows one view at a time.
- **The server** (`server/`): Node.js 22 with no npm packages. It serves `public/`, and provides the API for accounts, progress sync, discussions, AI and admin. Data lives in SQLite via Node's built-in `node:sqlite`.

## Server

```
server/
  index.js            starts the HTTP server
  app.js              request handling: security headers, API routing, static files, robots/sitemap
  lib/config.js       settings from environment variables (see .env.example)
  lib/db.js           SQLite schema, migrations and every query (swap this file to change databases)
  lib/http.js         router, JSON body parsing, cookies
  lib/security.js     CSP and other headers, same-site check for writes, rate limits
  lib/static.js       serves public/ with ETags and gzip; fills in %APP_URL% in HTML
  lib/auth.js         scrypt password hashing, sessions in an httpOnly cookie
  lib/ai.js           Anthropic Messages API over fetch, with streaming
  lib/mail.js         password-reset emails through Resend (printed to the console without a key)
  routes/auth.js      sign up, sign in, sign out, forgot/reset password, account settings, export, delete
  routes/data.js      /api/progress, /api/posts, /api/ai, /api/admin/stats, /api/health
  test/api.test.js    end-to-end tests against a real server, with fake AI and email services
```

### API

| Method and path | What it does |
|---|---|
| `GET /api/me` | The signed-in user, or `null` |
| `POST /api/auth/signup`, `/login`, `/logout` | Accounts and sessions |
| `POST /api/auth/forgot`, `/reset` | Password reset by email link (`/#reset-<token>`) |
| `PATCH /api/me`, `POST /api/me/password`, `DELETE /api/me`, `GET /api/me/export` | Account settings, data export, deletion |
| `GET /api/progress`, `PUT /api/progress/:key` | Synced `zto-*` progress keys (newest change wins) |
| `GET /api/posts?thread=`, `POST /api/posts`, `DELETE /api/posts/:id` | Discussions |
| `GET /api/ai/status`, `POST /api/ai` | AI requests (`stream: true` streams plain text; `json: true` returns parsed JSON) |
| `GET /api/admin/stats` | Admin dashboard data |
| `GET /api/health` | Health check for hosts and uptime monitors |

Every write must send the header `x-zto: 1` (the site's `ZTO.request` helper does this). Together with `SameSite=Lax` cookies, this blocks cross-site request forgery.

## How the website finds the server

`public/js/cloud.js` checks where it is running:

- **server mode**: `/api/health` answers, so accounts, sync, AI and discussions use the API;
- **claude.ai mode**: `window.claude` exists (the original artifact), so the platform provides those features;
- **local mode**: opened as a file or from a static host; everything that doesn't need a server still works.

The rest of the site only talks to `ZTO` (in `cloud.js`) and `ZDiscuss` (in `discuss.js`), so it doesn't care which mode it's in. `public/js/account.js` adds the sign-in dialog, account menu, account settings and admin pages in server mode.

## Routing

Every page is a URL hash, so links can be shared and the back button works.

| Hash | Page |
|---|---|
| `#home`, `#path` | Home with level picker; the personal path |
| `#learn`, `#<lesson-id>` | Animated lessons |
| `#patterns`, `#p-<id>` | DSA patterns (`p-sliding-window`) |
| `#problems`, `#q-<id>` | Coding problems and the judge (`q-two-sum`) |
| `#mock-interview`, `#me`, `#tools` | Mock interviews, progress, timer |
| `#lld`, `#d-<id>` | Low-level design patterns |
| `#hld`, `#t-<id>`, `#hld-guide`, `#playground` | System design |
| `#js-deep`, `#j-<id>` | JavaScript handbook |
| `#fe-sd`, `#f-<id>` | Frontend system design |

The router lives near the end of `index.html` (`function route()`). `js/ux.js` listens to the same `hashchange` to highlight the menus, record what you opened and render “My path”.

## Main parts

- **Lesson player** (inside `index.html`): SVG figures driven by step lists, with the code line for each step highlighted.
- **Pattern lessons** (`js/dsa-viz.js` + `content/think*.js`): each lesson’s `frames()` runs the real algorithm on a small example and records a frame per step. The player draws simple shapes (arrays, boxes, graphs, grids, interval bars). Because frames come from running the algorithm, the animation can’t drift from the code.
- **Judge** (`src/judge.js` → `js/judge.js`): the student’s code and the test harness run in a Web Worker created from a Blob, so nothing is `eval`’d on the page and infinite loops are stopped by `worker.terminate()`. Hidden tests are generated from a fixed seed; expected answers come from running the reference solution in the same worker.
- **System design playground** (inside `index.html`): a board of components and arrows, and a queueing simulation that reports p50/p99 latency, throughput, utilisation and cost.
- **My path** (`js/ux.js`): stages built from the chosen level, goal and interview date. Steps tick themselves off from the progress data below.

## Saved data

Everything is kept in `localStorage` under keys that start with `zto-`:

| Key | Holds |
|---|---|
| `zto-v1` | Lesson progress |
| `zto-code` | Solved and tried problems, saved code |
| `zto-path` | Level, goal and timing chosen in the picker |
| `zto-seen` | Patterns, concepts and pages opened |
| `zto-drill`, `zto-think` | Pattern-drill score, saved plans |
| `zto-mocks`, `zto-plan` | Mock-interview history, weekly plan |
| `zto-play` | System design boards per problem |
| `zto-jsh-done` | Finished handbook chapters |

## claude.ai mode

When the site runs as a claude.ai artifact, `js/cloud.js` wraps `window.claude.use(...)`:

- `sample`: AI calls (`ZTO.ask`, `ZTO.askJSON`), used by mock interviews and reviews.
- `db` + `user`: one private document per `zto-*` key under `data/users/<id>/`, synced newest-wins; plus the shared `posts` collection for discussions.
- `dictation`, `tts`: voice in mock interviews.

Each feature checks for its capability first and hides itself when it isn’t there.
