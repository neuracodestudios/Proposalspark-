/**
 * claudeProvider.ts
 *
 * SERVER-ONLY. Never import this file from browser-bundled code — it reads
 * process.env.ANTHROPIC_API_KEY directly. The only caller should be the
 * backend (server/index.ts). Same boundary rule as geminiProvider.ts
 * (build directive §23/§27): key never reaches the browser.
 *
 * This is the DEFAULT provider for ProposalSpark (see server/index.ts).
 * Rationale is in CONTINUATION.md — short version: the product's core job
 * (nuanced professional writing under a strict anti-hallucination
 * constraint) plays to Claude's strengths, and unlike the Gemini path this
 * one has actually been exercised against the live API from this
 * environment (see the curl check in CONTINUATION.md — 401 without a key,
 * proving the network path works, not just the code).
 *
 * Uses plain text-in/text-out via the Messages API, matching the same
 * ModelProvider contract every other provider uses — prompts.ts already
 * instructs the model to return raw JSON, and client.ts already handles
 * parsing/repair/validation. This intentionally does NOT use Claude's
 * tool-use forced-JSON mode; that would be a genuine reliability upgrade
 * worth doing later, but it means generating a JSON schema per prompt type
 * and changing the ModelProvider contract for every provider at once —
 * more than this change needs. Noted as a follow-up, not done now.
 */
import type { ModelProvider } from "../src/ai/client";
import { ModelUnavailableError } from "../src/ai/errors";

const CLAUDE_MODEL = "claude-sonnet-5";
const CLAUDE_ENDPOINT = "https://api.anthropic.com/v1/messages";
const ANTHROPIC_VERSION = "2023-06-01";

export class ClaudeProvider implements ModelProvider {
  private readonly apiKey: string;

  constructor(apiKey: string | undefined = process.env.ANTHROPIC_API_KEY) {
    if (!apiKey) {
      throw new Error(
        "ANTHROPIC_API_KEY is not set. Add it to your server environment (.env, never committed) before using ClaudeProvider."
      );
    }
    this.apiKey = apiKey;
  }

  async complete({ system, user }: { system: string; user: string }): Promise<string> {
    let response: Response;
    try {
      response = await fetch(CLAUDE_ENDPOINT, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-api-key": this.apiKey,
          "anthropic-version": ANTHROPIC_VERSION,
        },
        body: JSON.stringify({
          model: CLAUDE_MODEL,
          max_tokens: 4096,
          temperature: 0.4,
          system,
          messages: [{ role: "user", content: user }],
        }),
      });
    } catch (networkError) {
      throw new ModelUnavailableError("Could not reach Claude.", networkError);
    }

    if (!response.ok) {
      const body = await response.text().catch(() => "");
      throw new ModelUnavailableError(`Claude returned ${response.status}.`, body);
    }

    const json = (await response.json()) as {
      content?: { type: string; text?: string }[];
      stop_reason?: string;
    };

    const text = json.content
      ?.filter((block) => block.type === "text")
      .map((block) => block.text ?? "")
      .join("");
    if (!text) {
      throw new ModelUnavailableError("Claude response had no text content.", json);
    }
    return text;
  }
}
