/**
 * schemas.ts
 *
 * Every shape the AI is allowed to hand back to the application lives here.
 * Nothing downstream (UI, storage, exports) should trust raw model output —
 * it only ever sees data that has passed through one of these schemas.
 */
import { z } from "zod";

/* ---------------------------------------------------------------------- */
/*  Brief Analysis                                                         */
/* ---------------------------------------------------------------------- */

export const PricingEstimateSchema = z.object({
  competitive: z.string().min(1),
  recommended: z.string().min(1),
  premium: z.string().min(1),
  reasoning: z.string().min(1),
});
export type PricingEstimate = z.infer<typeof PricingEstimateSchema>;

export const BriefAnalysisSchema = z.object({
  clientGoal: z.string().min(1),
  problem: z.string().min(1),
  requirements: z.array(z.string()).default([]),
  deliverables: z.array(z.string()).default([]),
  timeline: z.string().default(""),
  budget: z.string().default(""),
  constraints: z.array(z.string()).default([]),
  risks: z.array(z.string()).default([]),
  missingInformation: z.array(z.string()).default([]),
  recommendedScope: z.array(z.string()).default([]),
  pricing: PricingEstimateSchema,
  proposalStrategy: z.string().min(1),
});
export type BriefAnalysis = z.infer<typeof BriefAnalysisSchema>;

/* ---------------------------------------------------------------------- */
/*  Proposal                                                               */
/* ---------------------------------------------------------------------- */

/**
 * The AI decides which sections belong in a given proposal (per the
 * directive: "Do not force every section into every proposal"), so the
 * section list is variable-length rather than a fixed struct.
 */
export const ProposalSectionTypeSchema = z.enum([
  "opening",
  "understanding",
  "approach",
  "deliverables",
  "process",
  "timeline",
  "investment",
  "expertise",
  "nextStep",
  "custom",
]);
export type ProposalSectionType = z.infer<typeof ProposalSectionTypeSchema>;

export const ProposalSectionSchema = z.object({
  id: z.string().min(1),
  type: ProposalSectionTypeSchema,
  title: z.string().min(1),
  content: z.string().min(1),
});
export type ProposalSection = z.infer<typeof ProposalSectionSchema>;

export const ProposalModeSchema = z.enum([
  "marketplace",
  "email",
  "short",
  "detailed",
  "sow",
]);
export type ProposalMode = z.infer<typeof ProposalModeSchema>;

export const ProposalOutputSchema = z.object({
  mode: ProposalModeSchema,
  sections: z.array(ProposalSectionSchema).min(1),
  /** Flattened, ready-to-copy rendering of `sections`, in order. */
  markdown: z.string().min(1),
});
export type ProposalOutput = z.infer<typeof ProposalOutputSchema>;

/* ---------------------------------------------------------------------- */
/*  Refinement                                                             */
/* ---------------------------------------------------------------------- */

export const RefinementCommandSchema = z.enum([
  "make_more_persuasive",
  "make_more_concise",
  "make_more_professional",
  "make_more_conversational",
  "focus_on_roi",
  "strengthen_opening",
  "improve_cta",
  "add_milestones",
  "improve_pricing",
  "remove_generic_language",
  "custom",
]);
export type RefinementCommand = z.infer<typeof RefinementCommandSchema>;

/* ---------------------------------------------------------------------- */
/*  Shared request context                                                 */
/* ---------------------------------------------------------------------- */

/**
 * Everything the user explicitly supplied. This is the *only* source of
 * truth the model is allowed to draw personal/professional claims from —
 * see guard.ts. Every field is optional because the product intentionally
 * never forces the user to fill in information already in the brief.
 */
export const ProposalContextSchema = z.object({
  clientName: z.string().optional(),
  yourName: z.string().optional(),
  yourExpertise: z.string().optional(),
  budget: z.string().optional(),
  timeline: z.string().optional(),
  hourlyRate: z.string().optional(),
});
export type ProposalContext = z.infer<typeof ProposalContextSchema>;
