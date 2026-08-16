/**
 * liveProvider.ts
 *
 * Real ModelProvider implementation. Calls the server-side proxy at
 * /api/ai-complete instead of talking to Anthropic directly — no API key
 * ever ships to the browser (see api/ai-complete.ts).
 *
 * Implements the same ModelProvider interface as MockProvider, so
 * AIService and everything upstream of it (the whole app) is unaffected
 * by which one is active. See service.ts for the switch.
 */
import type { ModelProvider } from './core/client';
import { ModelUnavailableError } from './core/errors';

export class LiveProvider implements ModelProvider {
  constructor(private readonly endpoint: string = '/api/ai-complete') {}

  async complete({ system, user }: { system: string; user: string }): Promise<string> {
    let response: Response;
    try {
      response = await fetch(this.endpoint, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ system, user }),
      });
    } catch (err) {
      throw new ModelUnavailableError(`Could not reach AI endpoint: ${String(err)}`);
    }

    if (!response.ok) {
      let detail = '';
      try {
        const body = await response.json();
        detail = body?.error ?? '';
      } catch {
        // ignore body parse failure, fall through with status only
      }
      if (response.status === 429) {
        throw new ModelUnavailableError('Rate limit reached. Please wait a moment and try again.');
      }
      throw new ModelUnavailableError(`AI endpoint returned ${response.status}. ${detail}`.trim());
    }

    const data = await response.json();
    if (!data?.text || typeof data.text !== 'string') {
      throw new ModelUnavailableError('AI endpoint returned an empty response.');
    }
    return data.text;
  }
}
