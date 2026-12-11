// All settings come from environment variables. See .env.example for what each one does.
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..', '..');
const int = (v, d) => (v === undefined || v === '' || isNaN(+v) ? d : +v);
const list = v => String(v || '').split(',').map(s => s.trim().toLowerCase()).filter(Boolean);

function loadConfig(env = process.env) {
  const appUrl = (env.APP_URL || 'http://localhost:' + int(env.PORT, 3000)).replace(/\/+$/, '');
  return {
    port: int(env.PORT, 3000),
    host: env.HOST || '0.0.0.0',
    appUrl,
    secureCookies: appUrl.startsWith('https://'),
    trustProxy: env.TRUST_PROXY === '1' || env.TRUST_PROXY === 'true',
    publicDir: path.join(ROOT, 'public'),
    dbPath: env.DATABASE_PATH || path.join(ROOT, 'data', 'zto.db'),
    sessionDays: int(env.SESSION_DAYS, 30),
    adminEmails: list(env.ADMIN_EMAILS),
    anthropicKey: env.ANTHROPIC_API_KEY || '',
    anthropicModel: env.ANTHROPIC_MODEL || 'claude-sonnet-5-5',
    anthropicUrl: env.ANTHROPIC_API_URL || 'https://api.anthropic.com/v1/messages',
    aiDailyLimit: int(env.AI_DAILY_LIMIT, 40),
    aiMaxTokens: int(env.AI_MAX_TOKENS, 1500),
    resendKey: env.RESEND_API_KEY || '',
    mailFrom: env.MAIL_FROM || 'Zero to Offer <no-reply@example.com>',
    logMail: env.NODE_ENV !== 'production'
  };
}

module.exports = { loadConfig, ROOT };
