import type { ModelProvider } from './core/client';
import { AIService } from './core/AIService';
import { MockProvider } from './mockProvider';
import { LiveProvider } from './liveProvider';

// Provider selection: VITE_AI_MODE='live' calls the real model through the
// server-side proxy at /api/ai-complete (see api/ai-complete.ts). Anything
// else — including unset — falls back to MockProvider, so a deployment
// missing this flag (or a local `npm run dev` with no API key configured)
// degrades to offline mode instead of breaking. Set VITE_AI_MODE=live in
// Vercel project settings once ANTHROPIC_API_KEY is configured there.
const provider: ModelProvider =
  import.meta.env.VITE_AI_MODE === 'live' ? new LiveProvider() : new MockProvider();

export const aiService = new AIService(provider, {
  info: (msg, meta) => console.info(`[ai] ${msg}`, meta ?? ''),
  warn: (msg, meta) => console.warn(`[ai] ${msg}`, meta ?? ''),
});
