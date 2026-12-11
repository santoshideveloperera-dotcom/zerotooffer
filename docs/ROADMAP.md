# Roadmap

What’s ready, and what to build next, in rough order of value.

## Ready now

- Accounts (email + password), password reset by email, account settings, data export and deletion
- Progress saved to the account and synced between devices (newest change wins)
- AI mock interviews, plan reviews, code reviews and design reviews, with per-user daily limits
- Discussions on every problem, pattern, chapter and design, with admin removal
- Voice in mock interviews using the browser’s own speech recognition and speech synthesis
- Admin page: users, activity, AI usage, recent posts
- Security headers, CSRF protection, rate limits, hashed passwords, httpOnly cookies
- SEO basics: title, description, social preview image, sitemap, robots.txt
- Privacy policy and terms (drafts to review)

## Next

### 1. Payments (Razorpay)
The database already has a `plan` column on `users` (default `free`). To add a paid plan:
1. Create plans in the Razorpay dashboard; add `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET` and `RAZORPAY_WEBHOOK_SECRET` to `.env`.
2. Add `server/routes/billing.js`:
   - `POST /api/billing/subscribe` creates a Razorpay subscription for the signed-in user and returns its id for Razorpay Checkout;
   - `POST /api/billing/webhook` verifies the `X-Razorpay-Signature` HMAC with the webhook secret and sets `users.plan` to `pro` (or back to `free`) on subscription events.
3. Gate features with a small helper next to `requireUser` in `server/lib/auth.js`, for example a higher `AI_DAILY_LIMIT` for `pro`.
4. Allow `https://checkout.razorpay.com` in the CSP in `server/lib/security.js`, and load Razorpay Checkout on the pricing page.

### 2. Sign in with Google
Most students expect it. Use Google’s OAuth 2.0 authorization code flow from the server (`/api/auth/google` → callback), and match users by verified email.

### 3. Email verification
Send a confirmation link on sign-up (the reset-token table and mailer already show the pattern). Require it before posting in discussions to cut spam.

### 4. SEO for every lesson
Pages currently use `#hash` URLs, which search engines treat as one page. Moving to real paths (`/patterns/sliding-window`, `/problems/two-sum`) and pre-rendering each page’s title, description and main text on the server would let every lesson rank on its own. This is the biggest growth lever once the product is stable.

### 5. More judge languages
The judge runs JavaScript in the browser for free. For Java, Python and C++, run a sandbox such as self-hosted [Judge0](https://judge0.com) on a separate small server, add `POST /api/judge` that forwards code plus the problem’s tests, and keep JavaScript in the browser.

### 6. Product analytics
Privacy-friendly page and event counts (for example self-hosted Plausible or Umami) to see which lessons people finish and where they drop off. Update the privacy policy when you add it.

### 7. Scale-out
When one server isn’t enough: Postgres instead of SQLite (all queries are in `server/lib/db.js`), and Redis for rate limits and sessions.
