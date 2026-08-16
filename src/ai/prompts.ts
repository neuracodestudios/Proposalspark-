/**
 * prompts.ts
 *
 * Prompt contracts. Each function is pure (brief in, prompt out), versioned,
 * and requests structured JSON output matching the corresponding schema in
 * schemas.ts. Nothing in the UI layer should construct prompt text directly —
 * every model call goes through one of these.
 *
 * Versioning: bump the `version` string whenever a prompt's instructions
 * change in a way that could alter output shape or behavior. AIService logs
 * the version alongside every request so regressions can be traced to a
 * specific prompt revision.
 */
import { assembleSystemPrompt } from "./guard";
import type {
  BriefAnalysis,
  ProposalContext,
  ProposalMode,
  ProposalOutput,
  RefinementCommand,
} from "./schemas";

export interface PromptContract {
  version: string;
  system: string;
  user: string;
  /** True if the model must return raw JSON with no prose/fences around it. */
  expectsJson: boolean;
}

function formatContext(context: ProposalContext): string {
  const lines = [
    context.clientName && `Client name: ${context.clientName}`,
    context.yourName && `Freelancer name: ${context.yourName}`,
    context.yourExpertise && `Freelancer expertise (user-supplied — the only expertise you may reference): ${context.yourExpertise}`,
    context.budget && `Stated budget: ${context.budget}`,
    context.timeline && `Stated timeline: ${context.timeline}`,
    context.hourlyRate && `Hourly rate: ${context.hourlyRate}`,
  ].filter(Boolean);
  return lines.length ? lines.join("\n") : "(no additional context supplied)";
}

/* ---------------------------------------------------------------------- */
/*  1. analyzeBrief                                                        */
/* ---------------------------------------------------------------------- */

export function analyzeBriefPrompt(brief: string, context: ProposalContext): PromptContract {
  const task = `
You are analyzing a freelance client brief to extract what a freelancer needs
to know before writing a proposal. Read the brief carefully and identify the
client's real objective, not just the literal task list.

Return ONLY a single JSON object with exactly this shape (no markdown fences,
no commentary before or after):

{
  "clientGoal": string,
  "problem": string,
  "requirements": string[],
  "deliverables": string[],
  "timeline": string,
  "budget": string,
  "constraints": string[],
  "risks": string[],
  "missingInformation": string[],
  "recommendedScope": string[],
  "pricing": {
    "competitive": string,
    "recommended": string,
    "premium": string,
    "reasoning": string
  },
  "proposalStrategy": string
}

Rules:
- "risks" should capture genuine scope ambiguity (e.g. undefined revision
  count, vague deliverables, unclear approval process) — not generic risk.
- "pricing" figures should be currency-formatted strings derived from the
  brief's stated or implied budget/scope, and clearly reasoned in
  "reasoning". Never state them as guaranteed market rates.
- If the brief doesn't mention something, use an empty string or empty array
  rather than inventing a plausible-sounding value.
`.trim();

  return {
    version: "analyzeBrief@1.0.0",
    system: assembleSystemPrompt(task),
    user: `CLIENT BRIEF:\n"""\n${brief.trim()}\n"""\n\nUSER-SUPPLIED CONTEXT:\n${formatContext(context)}`,
    expectsJson: true,
  };
}

/* ---------------------------------------------------------------------- */
/*  2. generateProposal                                                    */
/* ---------------------------------------------------------------------- */

const MODE_GUIDANCE: Record<ProposalMode, string> = {
  marketplace: "Short and direct, written for pasting into an Upwork/Fiverr-style application box. No letterhead framing.",
  email: "Professional email proposal, with a natural greeting and sign-off appropriate for direct client email.",
  short: "Highly concise — cut every section to its essential sentence. Prioritize clarity over completeness.",
  detailed: "More comprehensive, with fuller reasoning in the approach and process sections.",
  sow: "Structured like a professional Statement of Work: precise deliverables, milestones, and defined scope boundaries.",
};

export function generateProposalPrompt(
  analysis: BriefAnalysis,
  context: ProposalContext,
  mode: ProposalMode
): PromptContract {
  const task = `
Write a freelance proposal from the structured brief analysis below. The
proposal must sound specific, human, and confident — never generic AI filler.

Banned openings and phrases (do not use these or close paraphrases):
- "I am thrilled to submit my proposal..."
- "In today's competitive digital landscape..."
- "I understand that your business needs..."

Format target: ${MODE_GUIDANCE[mode]}

Choose only the sections that make sense for this brief and mode from:
opening, understanding, approach, deliverables, process, timeline,
investment, expertise, nextStep. Do not force a section that has nothing
real to say — omit it instead.

If scope ambiguity was flagged in "risks" or "missingInformation", the
proposal may note a sensible scope boundary (e.g. "two rounds of revisions
are included") where it naturally fits — do not editorialize about it.

Return ONLY a single JSON object with exactly this shape (no markdown
fences, no commentary before or after):

{
  "mode": "${mode}",
  "sections": [
    { "id": string, "type": "opening" | "understanding" | "approach" | "deliverables" | "process" | "timeline" | "investment" | "expertise" | "nextStep" | "custom", "title": string, "content": string }
  ],
  "markdown": string
}

"markdown" must be the sections rendered in order as clean markdown
(## heading per section), ready to copy directly to a client.
`.trim();

  return {
    version: "generateProposal@1.0.0",
    system: assembleSystemPrompt(task),
    user: `BRIEF ANALYSIS:\n${JSON.stringify(analysis, null, 2)}\n\nUSER-SUPPLIED CONTEXT:\n${formatContext(context)}`,
    expectsJson: true,
  };
}

/* ---------------------------------------------------------------------- */
/*  3. refineProposal                                                      */
/* ---------------------------------------------------------------------- */

const REFINEMENT_INSTRUCTIONS: Record<Exclude<RefinementCommand, "custom">, string> = {
  make_more_persuasive: "Sharpen the value proposition and outcome framing without adding unverified claims.",
  make_more_concise: "Cut every section to its essential sentence. Preserve meaning, remove padding.",
  make_more_professional: "Raise the register — precise, composed, senior-consultant tone.",
  make_more_conversational: "Loosen the tone toward natural, direct speech while staying professional.",
  focus_on_roi: "Reframe deliverables around the client's business outcome, not just task completion.",
  strengthen_opening: "Rewrite only the opening section to respond more directly and specifically to the client's stated problem.",
  improve_cta: "Rewrite only the closing/nextStep section into a clear, low-friction call to action.",
  add_milestones: "Add or clarify a milestone-based structure in the process/timeline sections.",
  improve_pricing: "Clarify how the investment section frames price against the value delivered.",
  remove_generic_language: "Find and rewrite any generic AI-sounding phrasing into specific, concrete language.",
};

export function refineProposalPrompt(
  proposal: ProposalOutput,
  command: RefinementCommand,
  context: ProposalContext,
  customInstruction?: string
): PromptContract {
  const instruction =
    command === "custom"
      ? (customInstruction ?? "").trim() || "Improve the proposal's clarity and persuasiveness."
      : REFINEMENT_INSTRUCTIONS[command];

  const task = `
You are revising an existing freelance proposal. Rewrite the full proposal —
do not append new text to the end, and do not return a diff. Apply this
instruction: "${instruction}"

Preserve section ids where the section still exists after the edit; assign a
new id only for genuinely new sections. Keep sections that the instruction
doesn't concern unchanged unless the edit naturally affects them.

Return ONLY a single JSON object in the exact same shape as the input
proposal (mode, sections[], markdown) — no markdown fences, no commentary.
`.trim();

  return {
    version: "refineProposal@1.0.0",
    system: assembleSystemPrompt(task),
    user: `CURRENT PROPOSAL:\n${JSON.stringify(proposal, null, 2)}\n\nUSER-SUPPLIED CONTEXT:\n${formatContext(context)}`,
    expectsJson: true,
  };
}

/* ---------------------------------------------------------------------- */
/*  4. recommendPricing (standalone re-price, e.g. after scope edits)      */
/* ---------------------------------------------------------------------- */

export function pricingPrompt(analysis: BriefAnalysis, context: ProposalContext): PromptContract {
  const task = `
Recommend three pricing figures for this project: competitive, recommended,
and premium. Base them on scope complexity, effort, risk, and timeline
pressure from the brief analysis below. These are estimates, not guarantees
— say so in "reasoning".

Return ONLY a single JSON object with exactly this shape:

{
  "competitive": string,
  "recommended": string,
  "premium": string,
  "reasoning": string
}
`.trim();

  return {
    version: "pricing@1.0.0",
    system: assembleSystemPrompt(task),
    user: `BRIEF ANALYSIS:\n${JSON.stringify(analysis, null, 2)}\n\nUSER-SUPPLIED CONTEXT:\n${formatContext(context)}`,
    expectsJson: true,
  };
}
