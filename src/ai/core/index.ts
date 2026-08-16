export { AIService } from "./AIService";
export type { AIServiceLogger, WithWarnings } from "./AIService";

export type { ModelProvider } from "./client";
export { runStructuredPrompt } from "./client";

export {
  AIServiceError,
  ModelUnavailableError,
  UnparsableResponseError,
  SchemaValidationError,
  InsufficientInputError,
  RetryBudgetExceededError,
} from "./errors";

export { ANTI_HALLUCINATION_RULE, assembleSystemPrompt, scanForFabrication } from "./guard";
export type { FabricationWarning } from "./guard";

export {
  analyzeBriefPrompt,
  generateProposalPrompt,
  refineProposalPrompt,
  pricingPrompt,
} from "./prompts";
export type { PromptContract } from "./prompts";

export {
  BriefAnalysisSchema,
  PricingEstimateSchema,
  ProposalOutputSchema,
  ProposalSectionSchema,
  ProposalContextSchema,
  ProposalModeSchema,
  RefinementCommandSchema,
} from "./schemas";
export type {
  BriefAnalysis,
  PricingEstimate,
  ProposalOutput,
  ProposalSection,
  ProposalSectionType,
  ProposalContext,
  ProposalMode,
  RefinementCommand,
} from "./schemas";
