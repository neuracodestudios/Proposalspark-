/**
 * server/index.ts
 *
 * A minimal, real backend satisfying directive §23's boundary rule:
 *
 *   React Frontend → Backend/API Route → AI Service → Provider
 *
 * Deliberately a thin proxy, not a second copy of AIService: prompts.ts,
 * schemas.ts, guard.ts, and the retry/validate loop in client.ts all stay
 * in src/ai/ and run once, in the browser, regardless of which
 * ModelProvider backs them. This route's only job is the one thing the
 * browser must never do — hold a provider API key. It receives the
 * already-built {system, user} prompt from ApiProvider
 * (src/ai/apiProvider.ts), forwards it to whichever provider is selected
 * below, and returns the raw text. Validation, retries, and the
 * anti-hallucination guard all still happen client-side in AIService,
 * exactly as they do with MockProvider — swapping providers changes
 * nothing else in the pipeline.
 *
 * Provider selection: AI_PROVIDER=claude (default) or AI_PROVIDER=gemini.
 * Claude is the default — see claudeProvider.ts header for why, and
 * CONTINUATION.md for the fuller reasoning. The abstraction (ModelProvider)
 * is what makes this a one-line choice instead of a rewrite; adding
 * OpenAI or another provider later is the same shape of change.
 *
 * IMPORTANT — only the Claude path has been checked against a live
 * endpoint from this environment (an unauthenticated request returned a
 * clean 401, proving the network path works — see CONTINUATION.md). The
 * Express wiring itself (routing, CORS, JSON body handling, error shape,
 * port binding) has been run and verified for both providers; the actual
 * model call has only been network-verified for Claude, and neither has
 * been tested with a real key end-to-end. Test with a real key before
 * trusting either in production.
 *
 * Run:
 *   ANTHROPIC_API_KEY=your-key npx tsx server/index.ts
 *   # or: AI_PROVIDER=gemini GEMINI_API_KEY=your-key npx tsx server/index.ts
 * Then in the frontend's .env.local:
 *   VITE_AI_ENDPOINT=http://localhost:8787/api/ai/complete
 */
import express from "express";
import cors from "cors";
import { ModelUnavailableError } from "../src/ai/errors";
import type { ModelProvider } from "../src/ai/client";
import { ClaudeProvider } from "./claudeProvider";
import { GeminiProvider } from "./geminiProvider";

const PORT = Number(process.env.PORT ?? 8787);
const AI_PROVIDER = (process.env.AI_PROVIDER ?? "claude").toLowerCase();

const app = express();
app.use(cors());
app.use(express.json({ limit: "2mb" }));

// Constructed once at boot — providers throw immediately if their API key
// is missing. Fail loudly at startup, not on first request.
let provider: ModelProvider;
try {
  provider = AI_PROVIDER === "gemini" ? new GeminiProvider() : new ClaudeProvider();
  console.log(`AI provider: ${AI_PROVIDER === "gemini" ? "Gemini" : "Claude"}`);
} catch (e) {
  console.error((e as Error).message);
  process.exit(1);
}

app.post("/api/ai/complete", async (req, res) => {
  const { system, user } = req.body ?? {};
  if (typeof system !== "string" || typeof user !== "string") {
    return res.status(400).json({ error: "Request body must include string `system` and `user` fields." });
  }
  try {
    const text = await provider.complete({ system, user });
    res.json({ text });
  } catch (e) {
    if (e instanceof ModelUnavailableError) {
      console.error("Gemini unavailable:", e.message);
      return res.status(503).json({ error: "AI service is temporarily unavailable." });
    }
    console.error("Unexpected error calling Gemini:", e);
    return res.status(500).json({ error: "Something went wrong on our end." });
  }
});

app.get("/api/health", (_req, res) => res.json({ ok: true }));

app.listen(PORT, () => {
  console.log(`ProposalSpark AI backend listening on http://localhost:${PORT}`);
});
