// Calls the Anthropic Messages API with plain fetch, optionally streaming text back as it arrives.
function normalise(input, system) {
  let messages;
  if (typeof input === 'string') messages = [{ role: 'user', content: input }];
  else if (Array.isArray(input)) messages = input.filter(m => m && (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string').map(m => ({ role: m.role, content: m.content }));
  else messages = [];
  // The API needs the conversation to start with the user and alternate roles.
  while (messages.length && messages[0].role !== 'user') messages.shift();
  const merged = [];
  for (const m of messages) { const last = merged[merged.length - 1]; if (last && last.role === m.role) last.content += '\n\n' + m.content; else merged.push({ ...m }); }
  return { messages: merged, system };
}

function createAI(cfg, fetchImpl = globalThis.fetch) {
  const enabled = () => !!cfg.anthropicKey;
  async function call({ input, system, stream, onText, maxTokens }) {
    const { messages } = normalise(input);
    if (!messages.length) throw Object.assign(new Error('Nothing to send.'), { status: 400 });
    const body = { model: cfg.anthropicModel, max_tokens: Math.min(maxTokens || cfg.aiMaxTokens, cfg.aiMaxTokens), messages };
    if (system) body.system = system;
    if (stream) body.stream = true;
    const r = await fetchImpl(cfg.anthropicUrl, {
      method: 'POST',
      headers: { 'x-api-key': cfg.anthropicKey, 'anthropic-version': '2023-06-01', 'content-type': 'application/json' },
      body: JSON.stringify(body)
    });
    if (!r.ok) {
      let detail = ''; try { detail = (await r.json()).error.message; } catch (e) {}
      const err = new Error('The AI service returned ' + r.status + (detail ? ': ' + detail : ''));
      err.status = r.status === 429 || r.status === 529 ? 503 : 502; throw err;
    }
    if (!stream) {
      const d = await r.json();
      return (d.content || []).filter(b => b.type === 'text').map(b => b.text).join('');
    }
    // Server-sent events: collect text deltas.
    const reader = r.body.getReader(), dec = new TextDecoder(); let buf = '', text = '';
    for (;;) {
      const { done, value } = await reader.read(); if (done) break;
      buf += dec.decode(value, { stream: true });
      let i;
      while ((i = buf.indexOf('\n\n')) >= 0) {
        const block = buf.slice(0, i); buf = buf.slice(i + 2);
        const line = block.split('\n').find(l => l.startsWith('data:')); if (!line) continue;
        let ev; try { ev = JSON.parse(line.slice(5)); } catch (e) { continue; }
        if (ev.type === 'content_block_delta' && ev.delta && ev.delta.type === 'text_delta') { text += ev.delta.text; if (onText) onText(ev.delta.text); }
        if (ev.type === 'error') throw Object.assign(new Error('The AI service failed mid-reply.'), { status: 502 });
      }
    }
    return text;
  }
  return { enabled, call };
}

// Pull the first JSON object out of a model reply (it sometimes wraps JSON in prose or code fences).
function extractJson(text) {
  const t = String(text).replace(/```(?:json)?/g, '');
  const start = t.indexOf('{'); if (start < 0) return null;
  let depth = 0, inStr = false, esc = false;
  for (let i = start; i < t.length; i++) {
    const c = t[i];
    if (inStr) { if (esc) esc = false; else if (c === '\\') esc = true; else if (c === '"') inStr = false; continue; }
    if (c === '"') inStr = true; else if (c === '{') depth++; else if (c === '}' && --depth === 0) { try { return JSON.parse(t.slice(start, i + 1)); } catch (e) { return null; } }
  }
  return null;
}

module.exports = { createAI, extractJson, normalise };
