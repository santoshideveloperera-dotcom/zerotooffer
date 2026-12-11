# Architecture

Zero to Offer is a static, single-page site. There is no framework and no bundler: `public/index.html` loads plain scripts in order, and a small hash router shows one view at a time.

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

## claude.ai capabilities

`js/cloud.js` wraps `window.claude.use(...)`:

- `sample`: AI calls (`ZTO.ask`, `ZTO.askJSON`), used by mock interviews and reviews.
- `db` + `user`: one private document per `zto-*` key under `data/users/<id>/`, synced newest-wins; plus the shared `posts` collection for discussions.
- `dictation`, `tts`: voice in mock interviews.

Each feature checks for its capability first and hides itself when it isn’t there. To run them on your own server, keep the same function names in `cloud.js` and `discuss.js` and call your API instead.
