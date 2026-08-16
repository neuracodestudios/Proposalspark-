import { describe, expect, it } from 'vitest';
import { validateFeedback } from './feedback';

describe('validateFeedback', () => {
  it('accepts a minimal valid payload', () => {
    const result = validateFeedback({ rating: 'up' });
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.data.rating).toBe('up');
      expect(result.data.message).toBeUndefined();
    }
  });

  it('accepts a full valid payload', () => {
    const result = validateFeedback({ rating: 'down', message: 'Pricing felt off', page: '/app/' });
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.data).toEqual({ rating: 'down', message: 'Pricing felt off', page: '/app/' });
    }
  });

  it('rejects a missing body', () => {
    expect(validateFeedback(undefined).ok).toBe(false);
    expect(validateFeedback(null).ok).toBe(false);
  });

  it('rejects an invalid rating value', () => {
    const result = validateFeedback({ rating: 'meh' });
    expect(result.ok).toBe(false);
  });

  it('rejects a non-string message', () => {
    const result = validateFeedback({ rating: 'up', message: 123 });
    expect(result.ok).toBe(false);
  });

  it('rejects an over-length message', () => {
    const result = validateFeedback({ rating: 'up', message: 'x'.repeat(2001) });
    expect(result.ok).toBe(false);
  });

  it('rejects a non-string page', () => {
    const result = validateFeedback({ rating: 'up', page: 42 });
    expect(result.ok).toBe(false);
  });
});
