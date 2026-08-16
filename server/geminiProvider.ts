/**
 * geminiProvider.ts
 *
 * SERVER-ONLY. Never import this file from browser-bundled code — it reads
 * process.env.GEMINI_API_KEY directly. The only caller should be a backend
 * API route (see route.example.ts). This is the enforcement point for
 * build directive §27: "Frontend -> API route -> Gemini", key never in
 * browser JS.
 */
import type { ModelProvider } from "../src/ai/client";
import { ModelUnavailableError } from "../src/ai/errors";

const GEMINI_MODEL = "gemini-2.0-flash";
const GEMINI_ENDPOINT = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent`;

export class GeminiProvider implements ModelProvider {
  private readonly apiKey: string;

  constructor(apiKey: string | undefined = process.env.GEMINI_API_KEY) {
    if (!apiKey) {
      throw new Error(
        "GEMINI_API_KEY is not set. Add it to your server environment (.env, never committed) before using GeminiProvider."
      );
    }
    this.apiKey = apiKey;
  }

  async complete({ system, user }: { system: string; user: string }): Promise<string> {
    let response: Response;
    try {
      response = await fetch(`${GEMINI_ENDPOINT}?key=${this.apiKey}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: system }] },
          contents: [{ role: "user", parts: [{ text: user }] }],
          generationConfig: {
            temperature: 0.4,
            responseMimeType: "application/json",
          },
        }),
      });
    } catch (networkError) {
      throw new ModelUnavailableError("Could not reach Gemini.", networkError);
    }

    if (!response.ok) {
      const body = await response.text().catch(() => "");
      throw new ModelUnavailableError(`Gemini returned ${response.status}.`, body);
    }

    const json = (await response.json()) as {
      candidates?: { content?: { parts?: { text?: string }[] } }[];
    };

    const text = json.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!text) {
      throw new ModelUnavailableError("Gemini response had no content.", json);
    }
    return text;
  }
}
