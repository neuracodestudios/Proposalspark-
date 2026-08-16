/**
 * feedback.ts
 *
 * Thin client for POST /api/feedback. Deliberately tolerant of failure:
 * feedback is a nice-to-have during the pilot, never something that should
 * block or error out the actual proposal workflow. Callers get a boolean
 * back so the UI can show a "thanks" or "couldn't send, try again" state,
 * but a failure here never throws.
 */
export interface FeedbackInput {
  rating: 'up' | 'down';
  message?: string;
  page?: string;
}

export async function submitFeedback(input: FeedbackInput): Promise<boolean> {
  try {
    const response = await fetch('/api/feedback', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(input),
    });
    return response.ok;
  } catch {
    return false;
  }
}
