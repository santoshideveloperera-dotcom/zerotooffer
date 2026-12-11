// Shared check: a translation must keep the English HTML tags, {0} number slots and <code> contents.
const tags = s => (s.match(/<\/?[a-z][a-z0-9]*\b[^>]*>/gi) || []).map(t => t.replace(/\s+/g, ' ').toLowerCase()).sort().join('|');
const slots = s => (s.match(/\{\d+\}/g) || []).sort().join('');
const codes = s => (s.match(/<code>[\s\S]*?<\/code>/gi) || []).sort().join('|');
export function check(en, tr) {
  if (typeof tr !== 'string' || !tr.trim()) return 'empty';
  if (tags(en) !== tags(tr)) return 'tags differ';
  if (slots(en) !== slots(tr)) return 'number slots differ';
  if (codes(en) !== codes(tr)) return 'code changed';
  return null;
}

