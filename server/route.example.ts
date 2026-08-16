/**
 * route.example.ts
 *
 * Example only — copy this into app/api/ai/analyze-brief/route.ts (Next.js
 * App Router) or adapt to your framework's route handler shape. The point
 * being demonstrated: the browser calls this endpoint, and only this
 * endpoint (running server-side) ever touches GeminiProvider / the API key.
 *
 * Mirror this pattern for generate-proposal, refine-proposal, and pricing —
 * one route per AIService method, all following the same try/catch shape.
 *
 * NOTE for whoever picks this up: this is an ALTERNATIVE architecture to
 * the one actually wired up right now (server/index.ts). server/index.ts
 * is a thin proxy — AIService (prompts, validation, retries, guard) runs
 * once, client-side, and the server only hides the API key. This file
 * shows the other valid shape — AIService running server-side per Next.js
 * route, with the client calling typed endpoints instead of a generic
 * complete(). Either is fine; don't run both at once, since that would
 * mean two independent copies of the prompt/validation logic. If you
 * migrate to this pattern, delete or retire apiProvider.ts's raw-complete
 * approach so there's a single source of truth again.
 */
import { AIService } from "../src/ai/AIService";
import { InsufficientInputError, SchemaValidationError } from "../src/ai/errors";
import { ProposalContextSchema } from "../src/ai/schemas";
import { GeminiProvider } from "./geminiProvider";

// Constructed once per server instance; GeminiProvider throws fast if the
// env var is missing, which is what we want at boot rather than mid-request.
const aiService = new AIService(new GeminiProvider(), {
  info: (msg, meta) => console.log(msg, meta),
  warn: (msg, meta) => console.warn(msg, meta),
});

interface AnalyzeBriefRequestBody {
  brief: string;
  context?: unknown;
}

export async function POST(request: Request): Promise<Response> {
  let body: AnalyzeBriefRequestBody;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Request body must be JSON." }, { status: 400 });
  }

  const contextResult = ProposalContextSchema.safeParse(body.context ?? {});
  if (!contextResult.success) {
    return Response.json({ error: "Invalid context payload." }, { status: 400 });
  }

  try {
    const analysis = await aiService.analyzeBrief(body.brief, contextResult.data);
    return Response.json({ data: analysis });
  } catch (error) {
    if (error instanceof InsufficientInputError) {
      return Response.json({ error: error.message }, { status: 422 });
    }
    if (error instanceof SchemaValidationError) {
      // Log the raw payload server-side for debugging; don't leak it to the client.
      console.error("analyze-brief schema validation failed", error.issues, error.raw);
      return Response.json({ error: "The AI response was malformed. Please try again." }, { status: 502 });
    }
    console.error("analyze-brief failed", error);
    return Response.json({ error: "Something went wrong analyzing the brief." }, { status: 502 });
  }
}
