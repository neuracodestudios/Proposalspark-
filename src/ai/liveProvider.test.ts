import { afterEach, describe, expect, it, vi } from 'vitest';
import { LiveProvider } from './liveProvider';
import { ModelUnavailableError } from './core/errors';

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' },
  });
}

describe('LiveProvider', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('posts system/user to the proxy endpoint and returns the text field', async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse({ text: 'hello from claude' }));
    vi.stubGlobal('fetch', fetchMock);

    const provider = new LiveProvider('/api/ai-complete');
    const result = await provider.complete({ system: 'sys', user: 'usr' });

    expect(result).toBe('hello from claude');
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/ai-complete',
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({ system: 'sys', user: 'usr' }),
      })
    );
  });

  it('throws ModelUnavailableError with a friendly message on 429', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(jsonResponse({ error: 'Rate limit exceeded' }, 429)));

    const provider = new LiveProvider();
    await expect(provider.complete({ system: 's', user: 'u' })).rejects.toThrow(ModelUnavailableError);
    await expect(provider.complete({ system: 's', user: 'u' })).rejects.toThrow(/rate limit/i);
  });

  it('throws ModelUnavailableError when the response has no text field', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(jsonResponse({})));

    const provider = new LiveProvider();
    await expect(provider.complete({ system: 's', user: 'u' })).rejects.toThrow(ModelUnavailableError);
  });

  it('throws ModelUnavailableError when fetch itself rejects (network failure)', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')));

    const provider = new LiveProvider();
    await expect(provider.complete({ system: 's', user: 'u' })).rejects.toThrow(ModelUnavailableError);
  });

  it('surfaces upstream error detail on non-2xx, non-429 responses', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(jsonResponse({ error: 'Upstream model call failed (503).' }, 502))
    );

    const provider = new LiveProvider();
    await expect(provider.complete({ system: 's', user: 'u' })).rejects.toThrow(/502/);
  });
});
