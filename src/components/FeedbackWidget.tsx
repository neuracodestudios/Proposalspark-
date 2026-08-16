import { useState } from 'react';
import { MessageSquarePlus, ThumbsUp, ThumbsDown, X } from 'lucide-react';
import { submitFeedback } from '../lib/feedback';

type Status = 'idle' | 'sending' | 'sent' | 'error';

/**
 * FeedbackWidget
 *
 * Pilot-stage feedback capture. Deliberately global and low-friction: a
 * small pill in the corner, available on every page, rather than wired
 * into individual save/export flows. That keeps it out of the way of the
 * core task and lets a tester leave feedback at whatever point actually
 * prompted it — mid-brief, right after generation, or after using nothing
 * at all.
 *
 * Submissions go to POST /api/feedback (see api/feedback.ts), which logs
 * them to Vercel's runtime logs — no database wired up for the pilot.
 */
export function FeedbackWidget() {
  const [open, setOpen] = useState(false);
  const [rating, setRating] = useState<'up' | 'down' | null>(null);
  const [message, setMessage] = useState('');
  const [status, setStatus] = useState<Status>('idle');

  const reset = () => {
    setOpen(false);
    setRating(null);
    setMessage('');
    setStatus('idle');
  };

  const handleSubmit = async () => {
    if (!rating) return;
    setStatus('sending');
    const ok = await submitFeedback({
      rating,
      message: message.trim() || undefined,
      page: window.location.pathname,
    });
    setStatus(ok ? 'sent' : 'error');
  };

  if (!open) {
    return (
      <button className="feedback-pill" onClick={() => setOpen(true)} aria-label="Give feedback">
        <MessageSquarePlus size={16} /> Feedback
      </button>
    );
  }

  return (
    <div className="feedback-panel" role="dialog" aria-label="Send feedback">
      <div className="feedback-panel-head">
        <span>Quick feedback</span>
        <button className="icon-btn" onClick={reset} aria-label="Close">
          <X size={15} />
        </button>
      </div>

      {status === 'sent' ? (
        <p className="feedback-thanks">Thanks — that helps a lot. 🙏</p>
      ) : (
        <>
          <div className="feedback-rating-row">
            <button
              className={`feedback-rating-btn ${rating === 'up' ? 'active-up' : ''}`}
              onClick={() => setRating('up')}
              aria-pressed={rating === 'up'}
            >
              <ThumbsUp size={16} /> Useful
            </button>
            <button
              className={`feedback-rating-btn ${rating === 'down' ? 'active-down' : ''}`}
              onClick={() => setRating('down')}
              aria-pressed={rating === 'down'}
            >
              <ThumbsDown size={16} /> Not quite
            </button>
          </div>
          <textarea
            className="feedback-textarea"
            placeholder="What worked, what didn't, what would make you pay for this? (optional)"
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            rows={3}
          />
          {status === 'error' && (
            <p className="error-text">Couldn't send that — mind trying again?</p>
          )}
          <div className="feedback-actions">
            <button className="text-btn" onClick={reset}>
              Cancel
            </button>
            <button
              className="primary"
              onClick={handleSubmit}
              disabled={!rating || status === 'sending'}
            >
              {status === 'sending' ? 'Sending…' : 'Send'}
            </button>
          </div>
        </>
      )}
    </div>
  );
}
