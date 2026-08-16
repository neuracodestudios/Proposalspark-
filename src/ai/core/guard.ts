/**
 * guard.ts
 *
 * The anti-hallucination policy is a product requirement, not a style
 * preference — so it is not left to prompt phrasing alone. It is:
 *   1. injected as a non-negotiable system rule on every call (assembleSystemPrompt)
 *   2. re-stated at the point of use in each prompt (see prompts.ts)
 *   3. backed by a cheap post-generation heuristic scan (scanForFabrication)
 *      that flags — but does not silently "fix" — suspicious content, because
 *      pattern-matching can't catch everything and false confidence is worse
 *      than no check at all.
 */
import type { ProposalContext } from "./schemas";

export const ANTI_HALLUCINATION_RULE = `
NON-NEGOTIABLE RULE — DO NOT VIOLATE:
You may only state facts, experience, credentials, past clients, results, or
numbers that were explicitly provided in the user-supplied context below.
If a detail is not present, omit it — do not invent, estimate, or imply it.
This applies to:
  - years of experience, certifications, or credentials
  - named past clients, testimonials, or case studies
  - performance numbers ("increased conversion by X%", "50 clients served")
  - awards or affiliations
When the user has not given you something to say about their track record,
write about approach and process instead (what you would do), never about
unverified outcomes (what you claim you already achieved).
`.trim();

/** Prepend the guard to any prompt-specific system instructions. */
export function assembleSystemPrompt(taskInstructions: string): string {
  return `${ANTI_HALLUCINATION_RULE}\n\n${taskInstructions}`.trim();
}

export interface FabricationWarning {
  pattern: string;
  excerpt: string;
}

/**
 * Heuristic, best-effort scan for content that looks fabricated because it
 * cites a track record the user never supplied. This is a safety net for
 * cases where the guard was ignored — it does not replace the system rule
 * above, and it is intentionally conservative to avoid false positives.
 */
export function scanForFabrication(
  text: string,
  context: ProposalContext
): FabricationWarning[] {
  const warnings: FabricationWarning[] = [];
  const suppliedExpertise = (context.yourExpertise ?? "").toLowerCase();

  const statPattern = /\b\d{1,3}\s?%\s?(increase|growth|improvement|boost|higher|more)\b/gi;
  const clientCountPattern = /\b(helped|worked with|served)\s+\d{2,}\+?\s+(clients|companies|businesses|brands)\b/gi;
  const awardPattern = /\b(award[- ]winning|certified\s+\w+\s+(expert|partner)|top\s+\d+%\s+on\s+\w+)\b/gi;

  for (const [label, pattern] of [
    ["unverified performance statistic", statPattern],
    ["unverified client count", clientCountPattern],
    ["unverified award/certification claim", awardPattern],
  ] as const) {
    const matches = text.match(pattern);
    if (!matches) continue;
    for (const m of matches) {
      // If the exact phrase is traceable to something the user actually typed
      // in their expertise field, don't flag it.
      if (suppliedExpertise && suppliedExpertise.includes(m.toLowerCase())) continue;
      warnings.push({ pattern: label, excerpt: m });
    }
  }

  return warnings;
}
