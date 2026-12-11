# Product marketing context — Zero to Offer

Document version: 1.1 (2026-12-11)

Every marketing, sales and product skill in `.claude/skills/` reads this file first. Keep it short and true. Anything marked **(assumption)** has not been checked with real users yet: test it before spending money on it.

## Product

- **Name:** Zero to Offer
- **What it is:** an interview-prep website for software engineers. You watch an algorithm work step by step, learn what to think first, then solve judged problems.
- **What's in it today:**
  - 25 DSA patterns, each with an animation, a real-world version, "what should come to mind first" and a "check these five ways" routine
  - 263 coding problems checked by real tests in the browser (JavaScript), with a "Think first" coach and a pattern drill
  - 57 animated lessons (JavaScript, TypeScript, Java code)
  - Low-level design: SOLID and 23 design patterns with runnable code
  - System design: 83 concepts and a playground with 210 designs you draw and simulate under load
  - JavaScript in depth (39 chapters) and frontend system design (8 designs)
  - AI mock interviews with scorecards, a personal path by level, progress tracking, search
- **Price:** free at launch. A paid plan comes only after the free version brings real users (Razorpay is planned; see `docs/ROADMAP.md`).
- **Languages:** everything except code is translatable. Menus and homepage are ready in Hindi and Spanish; the rest of the text and 13 more languages (Bengali, Telugu, Marathi, Tamil, Portuguese, French, German, Russian, Arabic, Chinese, Japanese, Korean, Indonesian) come from the machine-translation script (see `docs/I18N.md`). Code always stays in English.

## Market

- **Region:** worldwide. India is the first and biggest market; Spanish- and Portuguese-speaking Latin America, Southeast Asia (Indonesia), the Middle East and the US are all targets. Each language gets its own ads and landing copy in that language.
- **Who it's for (assumption):** students and freshers preparing for campus and off-campus placements, and working developers (1–6 years) switching to product companies.
- **Levels the site already supports:** beginner, interview-ready, senior.

## Positioning (assumption — test with users)

- Most prep sites hand you a list of questions. Zero to Offer teaches *how to think*: see the pattern move, know what to try first, then practise.
- Visual first: every pattern and many problems animate step by step.
- One place for DSA, LLD, HLD, JavaScript and frontend rounds.

## Competitors to study

LeetCode, GeeksforGeeks, Striver's A2Z sheet (takeUforward), NeetCode, InterviewBit / Scaler, Coding Ninjas, AlgoExpert, designedtoscale.app, ByteByteGo. Check their current prices and features before quoting them anywhere.

## Budget and constraints

- **Money:** zero spend on domain, server or tools until ads bring leads and payments. The founder will fund **advertising first**, in small tests.
- **Team:** one founder (ND) plus the AI agent team in `.claude/agents/`.
- **Hard rules:** no fake testimonials, no invented user counts, no "used by engineers at Google" claims, no company logos we don't have permission to use. Every claim in an ad must be true on the live site.

## Brand voice

Plain, friendly, specific. Talk like a senior engineer helping a junior one: short sentences, real examples, no hype words ("revolutionary", "ultimate", "crack any interview").

## Changelog

- 1.1 (2026-12-11): audience is now worldwide, not India only; site translation added.

- 1.0 (2026-12-11): first version, written from the product as built and the founder's stated goals.
