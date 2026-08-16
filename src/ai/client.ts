/**
 * client.ts
 *
 * The only place in the codebase that talks to a model provider. The rest of
 * AIService never sees a raw HTTP response — it gets back either validated
 * data or a typed error from errors.ts.
 *
 * Provider calls are made through ModelProvider so the app isn't locked to
 * Gemini at the type level, even though Gemini is the default per the
 * build directive. In production this client is called from a server route
 * (see server/route.example.ts), never directly from the browser — that
 * boundary is enforced by where this file is imported from, not by code
 * here, so keep it out of client-bundled UI code.
 */
import type { ZodType, z } from "zod";
import {
  ModelUnavailableError,
  RetryBudgetExceededError,
  SchemaValidationError,
  UnparsableResponseError,
} from "./errors";
import type { PromptContract } from "./prompts";

export interface ModelProvider {
  /** Send a system+user prompt, get back raw text. Throws on transport failure. */
  complete(args: { system: string; user: string }): Promise<string>;
}

const MAX_ATTEMPTS = 3;
const BASE_BACKOFF_MS = 400;

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Strip common wrapping the model adds despite instructions (markdown code
 * fences, leading "Here is the JSON:" prose) before attempting to parse.
 */
function extractJsonCandidate(raw: string): string {
  let text = raw.trim();

  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenced && fenced[1]) {
    text = fenced[1].trim();
  }

  // If there's still leading/trailing prose, take the outermost {...} or [...] span.
  const firstBrace = text.search(/[{[]/);
  if (firstBrace > 0) {
    const closer = text[firstBrace] === "{" ? "}" : "]";
    const lastCloser = text.lastIndexOf(closer);
    if (lastCloser > firstBrace) {
      text = text.slice(firstBrace, lastCloser + 1);
    }
  }

  return text;
}

/** Minimal, conservative repairs for the JSON errors models actually produce. */
function attemptJsonRepair(text: string): string {
  return text
    .replace(/,\s*([}\]])/g, "$1") // trailing commas
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, ""); // stray control chars
}

function parseJsonWithRepair(raw: string): unknown {
  const candidate = extractJsonCandidate(raw);
  try {
    return JSON.parse(candidate);
  } catch {
    try {
      return JSON.parse(attemptJsonRepair(candidate));
    } catch (finalError) {
      throw new UnparsableResponseError(raw, finalError);
    }
  }
}

export interface RunPromptOptions {
  provider: ModelProvider;
  prompt: PromptContract;
  /** Called once per failed attempt, useful for logging prompt version + attempt count. */
  onRetry?: (attempt: number, error: unknown) => void;
}

/**
 * Run a prompt contract end-to-end: call the provider, parse the response,
 * validate it against `schema`, and retry (with backoff) on transport or
 * parse failure. Schema validation failures are NOT retried blindly — a
 * malformed shape usually means the prompt itself needs fixing, so we
 * surface SchemaValidationError immediately with the offending payload
 * rather than burning the retry budget hoping for a different wrong answer.
 */
export async function runStructuredPrompt<S extends ZodType>(
  schema: S,
  { provider, prompt, onRetry }: RunPromptOptions
): Promise<z.output<S>> {
  let lastError: unknown;

  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
    try {
      const raw = await provider.complete({ system: prompt.system, user: prompt.user });

      if (!raw || !raw.trim()) {
        throw new UnparsableResponseError(raw ?? "");
      }

      const parsed = prompt.expectsJson ? parseJsonWithRepair(raw) : raw;
      const result = schema.safeParse(parsed);

      if (!result.success) {
        const issues = result.error.issues.map(
          (issue) => `${issue.path.join(".") || "(root)"}: ${issue.message}`
        );
        throw new SchemaValidationError(issues, parsed);
      }

      return result.data;
    } catch (error) {
      lastError = error;

      // Don't burn retries on a shape problem — that's a prompt bug, not flakiness.
      if (error instanceof SchemaValidationError) {
        throw error;
      }

      onRetry?.(attempt, error);
      if (attempt < MAX_ATTEMPTS) {
        await sleep(BASE_BACKOFF_MS * 2 ** (attempt - 1));
      }
    }
  }

  if (lastError instanceof UnparsableResponseError) {
    throw lastError;
  }
  throw new RetryBudgetExceededError(MAX_ATTEMPTS, lastError ?? new ModelUnavailableError());
}
