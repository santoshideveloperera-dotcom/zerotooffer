// Sends email through Resend's HTTP API when RESEND_API_KEY is set.
// Without a key (local development) it prints the email to the console instead.
function createMailer(cfg, fetchImpl = globalThis.fetch) {
  return async function sendMail({ to, subject, text }) {
    if (!cfg.resendKey) {
      if (cfg.logMail) console.log(`\n[mail] To: ${to}\n[mail] Subject: ${subject}\n${text}\n`);
      return { logged: true };
    }
    const r = await fetchImpl('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${cfg.resendKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from: cfg.mailFrom, to: [to], subject, text })
    });
    if (!r.ok) throw new Error('Email service returned ' + r.status);
    return { sent: true };
  };
}

module.exports = { createMailer };
