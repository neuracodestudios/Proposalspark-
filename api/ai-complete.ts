/**
 * api/ai-complete.ts
 *
 * The ONLY place the Anthropic API key is used. Runs server-side as a
 * Vercel serverless function — never bundled into browser code.
 *
 * Contract: receives { system, user } (matching ModelProvider.complete in
 * src/ai/core/client.ts) and returns { text } — raw model output, unparsed.
 * All JSON parsing, repair, schema validation, and retry logic stays
 * client-side in client.ts so this endpoint has zero knowledge of
 * ProposalSpark's domain schemas and doesn't need to change when they do.
 *
 * Deploy target: Vercel (Node.js serverless function runtime).
 * Required env var: ANTHROPIC_API_KEY (set in Vercel project settings,
 * NOT prefixed with VITE_ — that prefix would leak it into the client
 * bundle).
 */
import type { VercelRequest, VercelResponse } from '@vercel/node';

const ANTHROPIC_API_URL = 'https://api.anthropic.com/v1/messages';
const MODEL = 'claude-sonnet-4-6';
const MAX_TOKENS = 4096;

// Basic per-instance rate limiting to reduce abuse/cost blast radius on a
// pilot deployment. Not a substitute for real auth — see README §Security.
const WINDOW_MS = 60_000;
const MAX_REQUESTS_PER_WINDOW = 20;
const hits = new Map<string, number[]>();

function isRateLimited(key: string): boolean {
  const now = Date.now();
  const recent = (hits.get(key) ?? []).filter((t) => now - t < WINDOW_MS);
  recent.push(now);
  hits.set(key, recent);
  return recent.length > MAX_REQUESTS_PER_WINDOW;
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    res.status(204).end();
    return;
  }

  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }

  const clientKey =
    (req.headers['x-forwarded-for'] as string)?.split(',')[0]?.trim() ||
    req.socket?.remoteAddress ||
    'unknown';

  if (isRateLimited(clientKey)) {
    res.status(429).json({ error: 'Rate limit exceeded. Try again in a minute.' });
    return;
  }

  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    res.status(500).json({ error: 'Server misconfigured: ANTHROPIC_API_KEY is not set.' });
    return;
  }

  const { system, user } = (req.body ?? {}) as { system?: string; user?: string };

  if (!system || !user || typeof system !== 'string' || typeof user !== 'string') {
    res.status(400).json({ error: 'Request body must include string fields "system" and "user".' });
    return;
  }

  // Guard against pathological input inflating cost.
  if (system.length + user.length > 60_000) {
    res.status(413).json({ error: 'Prompt too large.' });
    return;
  }

  try {
    const upstream = await fetch(ANTHROPIC_API_URL, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model: MODEL,
        max_tokens: MAX_TOKENS,
        system,
        messages: [{ role: 'user', content: user }],
      }),
    });

    if (!upstream.ok) {
      const detail = await upstream.text().catch(() => '');
      res.status(upstream.status >= 500 ? 502 : upstream.status).json({
        error: `Upstream model call failed (${upstream.status}).`,
        detail: detail.slice(0, 500),
      });
      return;
    }

    const data = await upstream.json();
    const text = Array.isArray(data?.content)
      ? data.content
          .filter((block: { type?: string }) => block?.type === 'text')
          .map((block: { text?: string }) => block.text ?? '')
          .join('')
      : '';

    if (!text) {
      res.status(502).json({ error: 'Model returned no text content.' });
      return;
    }

    res.status(200).json({ text });
  } catch (err) {
    res.status(502).json({ error: 'Failed to reach the model provider.', detail: String(err) });
  }
}
