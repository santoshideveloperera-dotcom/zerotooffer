# Deploy

## Free preview (no server, no cost)

The site works without the server: lessons, animations, the judge, LLD, HLD and the path all run in the browser, and progress is saved in the browser. Accounts, discussions and AI mock interviews stay hidden until the server is deployed.

1. On GitHub open **Settings → Pages** and set **Source** to **GitHub Actions** (one time).
2. Every push to `main` runs `.github/workflows/pages.yml`, which builds `dist/` with `npm run build:static -- <url>` and publishes it.
3. The site appears at `https://<user>.github.io/<repo>/`.

# Deploying Zero to Offer

The whole product is one Node.js process: it serves the website from `public/` and the API under `/api/`, and keeps its data in one SQLite file. It needs **Node.js 22.12 or newer** and **no npm packages**.

## 1. Run it on your computer first

```bash
cp .env.example .env        # then edit .env
npm start                   # http://localhost:3000
npm test                    # 12 end-to-end tests
```

- Leave `ANTHROPIC_API_KEY` empty and AI features stay switched off; everything else works.
- Without `RESEND_API_KEY`, password-reset emails are printed in the terminal, so you can click the link while testing.
- Put your own email in `ADMIN_EMAILS`, sign up with it, and open `#admin`.

## 2. Accounts you’ll need

| Service | What for | Cost to start |
|---|---|---|
| A domain (e.g. zerotooffer.in) | Your web address | A yearly fee at any registrar |
| [Anthropic Console](https://console.anthropic.com) | AI mock interviews and reviews | Pay per use. **Set a monthly spending limit.** |
| [Resend](https://resend.com) | Password-reset emails | Has a free tier that covers an early launch |
| A host (pick one below) | Runs the server | A small paid plan with a volume; check each host’s current pricing |

### What AI will cost

Each AI request is one mock-interview turn or one review; a full mock interview is about 15 requests plus the scorecard. Your cost is set by how many requests users make and the model’s per-token price on [Anthropic’s pricing page](https://www.anthropic.com/pricing). Replies are capped at 1,500 tokens and each user gets 40 requests a day by default, so you can work out your worst case per user from those numbers. To spend less:

- lower `AI_DAILY_LIMIT` (for example to 20);
- set `ANTHROPIC_MODEL=claude-haiku-5-5`, which is several times cheaper;
- and always keep the spending limit in the Anthropic Console as a hard stop.

## 3. Pick a host

The SQLite file must live on **persistent storage**. Hosts that wipe the disk on every deploy (like Render’s free tier) will lose your users’ accounts.

### Option A: Railway (easiest)

1. Push this repo to GitHub (done).
2. On [railway.app](https://railway.app): **New project → Deploy from GitHub repo → zerotooffer**. Railway finds the `Dockerfile`.
3. In the service: **Settings → Volumes → Add volume**, mount path `/data`.
4. **Variables**: add everything from `.env.example`, with:
   - `APP_URL=https://your-domain`
   - `DATABASE_PATH=/data/zto.db`
   - `TRUST_PROXY=1`
   - your `ANTHROPIC_API_KEY`, `RESEND_API_KEY`, `MAIL_FROM` and `ADMIN_EMAILS`
5. **Settings → Networking → Custom domain**, add your domain, and set the DNS record Railway shows at your domain registrar. HTTPS is automatic.

### Option B: Fly.io

```bash
fly launch --no-deploy                  # accept the Dockerfile; choose the Mumbai (bom) region
fly volumes create zto_data --size 1 --region bom
```
Add to `fly.toml`:
```toml
[mounts]
  source = "zto_data"
  destination = "/data"
```
Then `fly secrets set APP_URL=https://your-domain DATABASE_PATH=/data/zto.db TRUST_PROXY=1 ANTHROPIC_API_KEY=… RESEND_API_KEY=… MAIL_FROM="…" ADMIN_EMAILS=…`, run `fly deploy`, and `fly certs add your-domain`.

### Option C: your own VPS (DigitalOcean, Lightsail, Hetzner)

On an Ubuntu server with Docker installed:
```bash
git clone https://github.com/santoshideveloperera-dotcom/zerotooffer && cd zerotooffer
cp .env.example .env && nano .env        # APP_URL=https://your-domain, DATABASE_PATH=/data/zto.db, TRUST_PROXY=1, keys…
docker build -t zerotooffer .
docker run -d --name zto --restart unless-stopped --env-file .env -v zto_data:/data -p 127.0.0.1:3000:3000 zerotooffer
```
Put [Caddy](https://caddyserver.com) in front for automatic HTTPS (`/etc/caddy/Caddyfile`):
```
your-domain {
  reverse_proxy 127.0.0.1:3000
}
```
To update later: `git pull && docker build -t zerotooffer . && docker rm -f zto && docker run …` (same run command).

## 4. Email setup (Resend)

1. Add and verify your domain in Resend (it gives you DNS records to add).
2. Create an API key and set `RESEND_API_KEY`.
3. Set `MAIL_FROM` to an address on that domain, for example `Zero to Offer <no-reply@your-domain>`.

## 4b. Payments with Cashfree (Pro)

Pro is a one-time pass: ₹299 for 30 days or ₹1,999 for 365 days, with no auto-renew. It raises the daily AI limit (mock interviews, plan reviews). Everything else stays free. Without Cashfree keys the site behaves exactly as before: no paywall, no Pro box.

1. Sign up at merchant.cashfree.com and finish KYC (PAN, Aadhaar, bank account). Until KYC is approved you can only use test mode.
2. In the dashboard, open Developers → API Keys. Copy the **test** App ID and Secret Key first.
3. Set these on the server (never commit them):
   ```
   CASHFREE_APP_ID=...
   CASHFREE_SECRET_KEY=...
   CASHFREE_ENV=sandbox          # change to production after KYC, with the production keys
   AI_FREE_DAILY=3               # free accounts' AI requests per day when payments are on
   AI_DAILY_LIMIT=40             # Pro accounts' AI requests per day
   PRO_PRICE_MONTH=299           # optional
   PRO_PRICE_YEAR=1999           # optional
   ```
4. In the Cashfree dashboard, add a webhook for payment events pointing to `https://YOUR-DOMAIN/api/billing/webhook`. The server checks Cashfree's signature on every call. (The order also carries this URL automatically when APP_URL starts with https.)
5. Whitelist your domain in Cashfree (Developers → Whitelisting) before going live, or production checkout is refused.
6. Test: sign in, open Pricing, pay with Cashfree's test UPI/card details. You come back to the site and Pro shows "until <date>". The admin page lists recent payments and revenue.

How Pro is granted: the page never decides. The server asks Cashfree for the order status, checks the amount and the owner, and only then adds days. A second purchase adds days on top of the remaining time.

## 5. Backups

All data is in one file, `zto.db`. Back it up daily:

- **VPS:** a cron job using SQLite’s online backup, which is safe while the app runs:
  ```bash
  0 3 * * * docker exec zto node -e "const{DatabaseSync}=require('node:sqlite');new DatabaseSync('/data/zto.db').exec(\"VACUUM INTO '/data/backup-$(date +\%a).db'\")"
  ```
  This keeps one copy for each weekday. Copy them off the server too (for example with `rclone` to cloud storage).
- **Railway / Fly.io:** use their volume snapshots, or run the same command from a scheduled job.
- For continuous backups to S3 or R2, look at [Litestream](https://litestream.io).

## 6. Before you announce it

- [ ] `APP_URL` is your real `https://` address (it drives secure cookies, email links and social previews).
- [ ] You signed up with an `ADMIN_EMAILS` address and can open `#admin`.
- [ ] A password reset email arrives and its link works.
- [ ] The Anthropic spending limit is set.
- [ ] `public/privacy.html` and `public/terms.html` have been reviewed, with your legal name and address added.
- [ ] The support email in the footer, privacy page and terms is one you actually read.
- [ ] Daily backups are running and you’ve restored one once to check it.
- [ ] `https://your-domain/api/health` is added to a free uptime monitor (UptimeRobot, Better Stack).
- [ ] You’ve submitted `https://your-domain/sitemap.xml` in Google Search Console.

## When you outgrow one server

SQLite on one server comfortably handles thousands of daily users. When you need more than one server:

- move the data to Postgres (all queries are in `server/lib/db.js`);
- move the in-memory rate limits in `server/lib/security.js` to Redis.
