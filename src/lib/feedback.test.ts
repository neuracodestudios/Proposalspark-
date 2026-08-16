import { afterEach, describe, expect, it, vi } from 'vitest';
import { submitFeedback } from './feedback';

describe('submitFeedback', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('returns true and posts the payload on success', async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response(null, { status: 200 }));
    vi.stubGlobal('fetch', fetchMock);

    const ok = await submitFeedback({ rating: 'up', message: 'Nice', page: '/app/' });

    expect(ok).toBe(true);
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/feedback',
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({ rating: 'up', message: 'Nice', page: '/app/' }),
      })
    );
  });

  it('returns false on a non-2xx response', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(null, { status: 500 })));
    const ok = await submitFeedback({ rating: 'down' });
    expect(ok).toBe(false);
  });

  it('returns false, never throws, when fetch rejects', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('offline')));
    await expect(submitFeedback({ rating: 'up' })).resolves.toBe(false);
  });
});
