/**
 * apiProvider.ts
 *
 * Browser-safe `ModelProvider`. It never touches an API key — it POSTs the
 * prompt to a same-origin backend route, which is the only place allowed to
 * hold `GEMINI_API_KEY` and construct `GeminiProvider`
 * (see server/geminiProvider.ts, server/route.example.ts).
 *
 * This is the provider ProposalSpark should use in any real deployment.
 * `ai/index.ts` currently wires up MockProvider instead because this
 * sandbox has no backend process and no network path to the Gemini API —
 * swap the export in ai/index.ts once a real `/api/ai/complete` route
 * exists.
 */
import type { ModelProvider } from "./client";

export class ApiProvider implements ModelProvider {
  constructor(private readonly endpoint: string = "/api/ai/complete") {}

  async complete({ system, user }: { system: string; user: string }): Promise<string> {
    const res = await fetch(this.endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ system, user }),
    });
    if (!res.ok) {
      throw new Error(`AI backend returned ${res.status}`);
    }
    const data = await res.json();
    return data.text as string;
  }
}
