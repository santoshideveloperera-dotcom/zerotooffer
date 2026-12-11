// Machine-translates missing strings with the Anthropic Message Batches API (half the normal price).
// Needs ANTHROPIC_API_KEY in the environment. Resumable: re-run it and it only sends what is missing;
// a batch that is still running is picked up from i18n/.batch.json.
//
// Usage:
//   node scripts/i18n-translate.mjs                       all languages, all text
//   node scripts/i18n-translate.mjs --langs hi,es --part core
//   node scripts/i18n-translate.mjs --model claude-sonnet-5-5   (default claude-haiku-5-5)
//   node scripts/i18n-translate.mjs --dry                 show how much would be sent, send nothing
// Then: node scripts/i18n-build.mjs
import { readFileSync, writeFileSync, existsSync, unlinkSync } from 'node:fs';
import { check } from './i18n-check.mjs';

const NAMES = { hi: 'Hindi', bn: 'Bengali', te: 'Telugu', mr: 'Marathi', ta: 'Tamil', es: 'Spanish (neutral, for Latin America and Spain)',
  pt: 'Brazilian Portuguese', fr: 'French', de: 'German', ru: 'Russian', ar: 'Modern Standard Arabic', zh: 'Simplified Chinese',
  ja: 'Japanese', ko: 'Korean', id: 'Indonesian' };
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d; };
const langs = arg('langs', Object.keys(NAMES).join(',')).split(',');
const part = arg('part', 'all'), model = arg('model', 'claude-haiku-5-5'), dry = process.argv.includes('--dry');
const KEY = process.env.ANTHROPIC_API_KEY;
const API = 'https://api.anthropic.com/v1/messages/batches';
const H = { 'x-api-key': KEY, 'anthropic-version': '2023-06-01', 'content-type': 'application/json' };
const STATE = 'i18n/.batch.json';

const src = JSON.parse(readFileSync('i18n/source.json', 'utf8'));
const load = l => existsSync(`i18n/${l}.json`) ? JSON.parse(readFileSync(`i18n/${l}.json`, 'utf8')) : {};
const save = (l, o) => writeFileSync(`i18n/${l}.json`, JSON.stringify(Object.fromEntries(Object.entries(o).sort()), null, 0).replace(/","/g, '",\n"') + '\n');

const system = lang => `You translate the website "Zero to Offer", an interview-prep site that teaches algorithms, data structures, low-level design and system design to software engineers, into ${NAMES[lang]}.
Rules:
- Return only a JSON object with exactly the same keys as the input and the translations as values.
- Keep every HTML tag and attribute exactly as it is (same tags, same order, same attribute values). Translate only the visible text between tags.
- Never translate anything inside <code>…</code> or <kbd>…</kbd>. Keep {0}, {1}… exactly; they are numbers filled in later.
- Keep code identifiers, function names, Big-O notation (O(n log n)), and company and product names unchanged.
- Use the words developers in that language really use. Where engineers normally say the English term (for example hash map, stack, queue, BFS, DFS, DP, cache, load balancer, sharding), keep the English term, optionally with a short native word the first time it helps.
- Friendly, clear, short sentences, like a senior engineer teaching a junior. Use the informal "you" where the language has one, unless that sounds rude.
- Keep punctuation and symbols like ▶ → ✓ as they are.`;

function chunks(lang, have) {
  const todo = Object.entries(src).filter(([h, v]) => !(h in have) && (part === 'all' || v.part === part));
  const out = []; let cur = {}, size = 0;
  for (const [h, v] of todo) {
    if (size + v.en.length > 5000 && size) { out.push(cur); cur = {}; size = 0; }
    cur[h] = v.en; size += v.en.length;
  }
  if (size) out.push(cur);
  return out;
}

async function submit() {
  const requests = []; let chars = 0;
  for (const lang of langs) {
    chunks(lang, load(lang)).forEach((c, i) => {
      chars += Object.values(c).reduce((a, s) => a + s.length, 0);
      requests.push({ custom_id: `${lang}-${i}`, params: { model, max_tokens: 16000, system: system(lang),
        messages: [{ role: 'user', content: JSON.stringify(c) }] } });
    });
  }
  console.log(`${requests.length} requests, ${chars.toLocaleString()} English characters across ${langs.length} languages, model ${model}`);
  if (dry || !requests.length) return null;
  if (!KEY) throw new Error('Set ANTHROPIC_API_KEY first.');
  const r = await fetch(API, { method: 'POST', headers: H, body: JSON.stringify({ requests }) });
  const b = await r.json(); if (!r.ok) throw new Error(JSON.stringify(b));
  writeFileSync(STATE, JSON.stringify({ id: b.id }));
  console.log('Batch', b.id, 'submitted. Waiting (this can take up to a few hours; you can stop and re-run later).');
  return b.id;
}

async function collect(id) {
  for (;;) {
    const b = await (await fetch(`${API}/${id}`, { headers: H })).json();
    if (b.processing_status === 'ended') {
      const text = await (await fetch(b.results_url, { headers: H })).text();
      const per = {}; let ok = 0, bad = 0;
      for (const line of text.split('\n').filter(Boolean)) {
        const r = JSON.parse(line); const lang = r.custom_id.split('-')[0];
        if (r.result.type !== 'succeeded') { bad++; continue; }
        const t = r.result.message.content.map(c => c.text || '').join('');
        let obj; try { obj = JSON.parse(t.slice(t.indexOf('{'), t.lastIndexOf('}') + 1)); } catch (e) { bad++; continue; }
        const into = per[lang] || (per[lang] = load(lang));
        for (const [h, v] of Object.entries(obj)) { if (src[h] && !check(src[h].en, v)) { into[h] = v; ok++; } else bad++; }
      }
      for (const [l, o] of Object.entries(per)) save(l, o);
      unlinkSync(STATE);
      console.log(`Saved ${ok} translations; ${bad} rejected (re-run to retry them).`);
      return;
    }
    process.stdout.write(`  ${b.processing_status}: ${JSON.stringify(b.request_counts)}\r`);
    await new Promise(r => setTimeout(r, 30000));
  }
}

const pending = existsSync(STATE) ? JSON.parse(readFileSync(STATE, 'utf8')).id : null;
const id = pending || await submit();
if (id) await collect(id);
