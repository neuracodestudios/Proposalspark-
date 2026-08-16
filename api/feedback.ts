/**
 * api/feedback.ts
 *
 * Pilot-stage feedback capture. Deliberately zero-infra: no database, no
 * email service. It validates the payload and writes a single structured
 * JSON line to stdout, which Vercel captures as runtime logs — pullable
 * later via `vercel logs` or the dashboard's Logs tab. That's enough for
 * a handful of pilot testers; swap for a real store (Postgres/Airtable/
 * a Slack webhook) once volume justifies it — this file is the only
 * place that would need to change.
 */
import type { VercelRequest, VercelResponse } from '@vercel/node';

const WINDOW_MS = 60_000;
const MAX_REQUESTS_PER_WINDOW = 10;
const hits = new Map<string, number[]>();

function isRateLimited(key: string): boolean {
  const now = Date.now();
  const recent = (hits.get(key) ?? []).filter((t) => now - t < WINDOW_MS);
  recent.push(now);
  hits.set(key, recent);
  return recent.length > MAX_REQUESTS_PER_WINDOW;
}

const MAX_MESSAGE_LENGTH = 2000;

export interface FeedbackPayload {
  rating: 'up' | 'down';
  message?: string;
  page?: string;
}

export function validateFeedback(body: unknown): { ok: true; data: FeedbackPayload } | { ok: false; error: string } {
  if (!body || typeof body !== 'object') {
    return { ok: false, error: 'Request body must be a JSON object.' };
  }
  const { rating, message, page } = body as Record<string, unknown>;

  if (rating !== 'up' && rating !== 'down') {
    return { ok: false, error: 'Field "rating" must be "up" or "down".' };
  }
  if (message !== undefined && typeof message !== 'string') {
    return { ok: false, error: 'Field "message" must be a string.' };
  }
  if (typeof message === 'string' && message.length > MAX_MESSAGE_LENGTH) {
    return { ok: false, error: `Field "message" must be under ${MAX_MESSAGE_LENGTH} characters.` };
  }
  if (page !== undefined && typeof page !== 'string') {
    return { ok: false, error: 'Field "page" must be a string.' };
  }

  return { ok: true, data: { rating, message: message as string | undefined, page: page as string | undefined } };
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

  const result = validateFeedback(req.body);
  if (!result.ok) {
    res.status(400).json({ error: result.error });
    return;
  }

  // Structured log line — this is the "storage." Pull it from Vercel's
  // Runtime Logs (dashboard → project → Logs, or `vercel logs`).
  console.info(
    JSON.stringify({
      type: 'proposalspark.feedback',
      timestamp: new Date().toISOString(),
      rating: result.data.rating,
      message: result.data.message ?? null,
      page: result.data.page ?? null,
    })
  );

  res.status(200).json({ ok: true });
}
