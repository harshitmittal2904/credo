// Vercel serverless proxy for Credo Hiring. Keeps the API key off the browser.
// Env vars: ANTHROPIC_API_KEY (required), CLAUDE_MODEL (optional, default claude-sonnet-5-5)
// Body: { system, user, file?: { type: 'application/pdf', data: <base64> }, max_tokens? }
// Not logged: resumes and message bodies are never written to logs.
const MAX_USER = 30000;
const MAX_FILE_B64 = 7 * 1024 * 1024; // about 5 MB of PDF once base64-encoded
const hits = new Map();

function limited(ip) {
  const now = Date.now(), win = 60_000, max = 30;
  const arr = (hits.get(ip) || []).filter(t => now - t < win);
  arr.push(now); hits.set(ip, arr);
  return arr.length > max;
}

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST only' });
  if (!process.env.ANTHROPIC_API_KEY) return res.status(503).json({ error: 'no_key' });
  const ip = String(req.headers['x-forwarded-for'] || req.socket?.remoteAddress || 'anon').split(',')[0].trim();
  if (limited(ip)) return res.status(429).json({ error: 'rate_limited' });
  const { system, user, file, max_tokens } = req.body || {};
  if (!user) return res.status(400).json({ error: 'missing user' });
  const content = [];
  if (file) {
    if (file.type !== 'application/pdf' || typeof file.data !== 'string' || file.data.length > MAX_FILE_B64) return res.status(400).json({ error: 'bad file' });
    content.push({ type: 'document', source: { type: 'base64', media_type: 'application/pdf', data: file.data } });
  }
  content.push({ type: 'text', text: String(user).slice(0, MAX_USER) });
  try {
    const r = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-api-key': process.env.ANTHROPIC_API_KEY, 'anthropic-version': '2023-06-01' },
      body: JSON.stringify({
        model: process.env.CLAUDE_MODEL || 'claude-sonnet-5-5',
        max_tokens: Math.min(Number(max_tokens) || 1800, 3000),
        system: String(system || ''),
        messages: [{ role: 'user', content }]
      })
    });
    const d = await r.json();
    if (!r.ok) return res.status(502).json({ error: 'upstream' });
    const text = (d.content || []).filter(b => b.type === 'text').map(b => b.text).join('');
    return res.status(200).json({ text });
  } catch (e) {
    return res.status(500).json({ error: 'proxy_error' });
  }
}
