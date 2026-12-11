// Starts the Zero to Offer server: the website plus its API, on one port.
const http = require('node:http');
const { loadConfig } = require('./lib/config');
const { openDb } = require('./lib/db');
const { createApp } = require('./app');

const cfg = loadConfig();
const db = openDb(cfg.dbPath);
const server = http.createServer(createApp({ cfg, db }));
server.requestTimeout = 120000;
server.headersTimeout = 20000;

server.listen(cfg.port, cfg.host, () => {
  console.log(`Zero to Offer is running at ${cfg.appUrl}`);
  console.log(`Database: ${cfg.dbPath}`);
  console.log(cfg.anthropicKey ? `AI: on (${cfg.anthropicModel}, ${cfg.aiDailyLimit} requests per user per day)` : 'AI: off (set ANTHROPIC_API_KEY to turn it on)');
  if (!cfg.resendKey) console.log('Email: printed to this console (set RESEND_API_KEY to send real email)');
});

function shutdown(sig) {
  console.log(`\n${sig} received, shutting down…`);
  server.close(() => { db.close(); process.exit(0); });
  setTimeout(() => process.exit(0), 5000).unref();
}
process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
