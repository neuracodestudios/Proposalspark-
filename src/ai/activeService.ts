/**
 * activeService.ts
 *
 * The single place that decides which ModelProvider backs the app's
 * AIService instance. Everything else (pages, components) imports
 * `aiService`, `AI_PROVIDER_NAME`, and `IS_LIVE_PROVIDER` from here — never
 * constructs its own.
 *
 * Provider selection is automatic based on `VITE_AI_ENDPOINT`:
 *   - unset  → MockProvider (offline demo engine, see mockProvider.ts header)
 *   - set    → ApiProvider pointed at that endpoint (real backend)
 *
 * The backend itself picks its provider via AI_PROVIDER=claude|gemini
 * (default claude — see server/index.ts and server/claudeProvider.ts for
 * why). This file can't know that choice from the browser, so the display
 * label is driven by VITE_AI_PROVIDER_LABEL, which you should set to match
 * whatever server/index.ts is actually running. It defaults to "Claude"
 * since that's the backend default too — but if you switch the backend to
 * Gemini, update this env var or the badge will lie.
 *
 * To go live: stand up the backend (`npm run server`, see server/index.ts
 * for env vars), then set VITE_AI_ENDPOINT=http://localhost:8787/api/ai/complete
 * (or your deployed URL) in .env.local. No code change needed.
 */
import { AIService } from "./AIService";
import { MockProvider } from "./mockProvider";
import { ApiProvider } from "./apiProvider";

const apiEndpoint = import.meta.env.VITE_AI_ENDPOINT as string | undefined;
const providerLabel = (import.meta.env.VITE_AI_PROVIDER_LABEL as string | undefined) ?? "Claude";

export const AI_PROVIDER_NAME = apiEndpoint ? providerLabel : "Local demo engine (no live model connected)";
export const IS_LIVE_PROVIDER = Boolean(apiEndpoint);

const provider = apiEndpoint ? new ApiProvider(apiEndpoint) : new MockProvider();

export const aiService = new AIService(provider, {
  info: (msg, meta) => console.debug(msg, meta),
  warn: (msg, meta) => console.warn(msg, meta),
});
