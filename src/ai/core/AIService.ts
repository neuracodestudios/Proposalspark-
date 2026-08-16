/**
 * AIService.ts
 *
 * The facade the rest of the app talks to. UI components never import
 * prompts.ts, client.ts, or guard.ts directly — they call AIService and get
 * back validated data or a typed error. This is what keeps raw provider
 * logic out of components (build directive §26).
 */
import { runStructuredPrompt, type ModelProvider } from "./client";
import { InsufficientInputError } from "./errors";
import { scanForFabrication, type FabricationWarning } from "./guard";
import {
  analyzeBriefPrompt,
  generateProposalPrompt,
  pricingPrompt,
  refineProposalPrompt,
} from "./prompts";
import {
  BriefAnalysisSchema,
  PricingEstimateSchema,
  ProposalOutputSchema,
  type BriefAnalysis,
  type PricingEstimate,
  type ProposalContext,
  type ProposalMode,
  type ProposalOutput,
  type RefinementCommand,
} from "./schemas";

const MIN_BRIEF_LENGTH = 20;

export interface AIServiceLogger {
  info?(message: string, meta?: Record<string, unknown>): void;
  warn?(message: string, meta?: Record<string, unknown>): void;
}

export interface WithWarnings<T> {
  data: T;
  warnings: FabricationWarning[];
}

export class AIService {
  constructor(
    private readonly provider: ModelProvider,
    private readonly logger: AIServiceLogger = {}
  ) {}

  async analyzeBrief(brief: string, context: ProposalContext = {}): Promise<BriefAnalysis> {
    if (!brief || brief.trim().length < MIN_BRIEF_LENGTH) {
      throw new InsufficientInputError();
    }

    const prompt = analyzeBriefPrompt(brief, context);
    this.logger.info?.("ai.analyzeBrief.start", { promptVersion: prompt.version });

    return runStructuredPrompt(BriefAnalysisSchema, {
      provider: this.provider,
      prompt,
      onRetry: (attempt, error) =>
        this.logger.warn?.("ai.analyzeBrief.retry", { attempt, promptVersion: prompt.version, error: String(error) }),
    });
  }

  async recommendPricing(analysis: BriefAnalysis, context: ProposalContext = {}): Promise<PricingEstimate> {
    const prompt = pricingPrompt(analysis, context);
    this.logger.info?.("ai.pricing.start", { promptVersion: prompt.version });

    return runStructuredPrompt(PricingEstimateSchema, {
      provider: this.provider,
      prompt,
      onRetry: (attempt, error) =>
        this.logger.warn?.("ai.pricing.retry", { attempt, promptVersion: prompt.version, error: String(error) }),
    });
  }

  async generateProposal(
    analysis: BriefAnalysis,
    context: ProposalContext = {},
    mode: ProposalMode = "detailed"
  ): Promise<WithWarnings<ProposalOutput>> {
    const prompt = generateProposalPrompt(analysis, context, mode);
    this.logger.info?.("ai.generateProposal.start", { promptVersion: prompt.version, mode });

    const data = await runStructuredPrompt(ProposalOutputSchema, {
      provider: this.provider,
      prompt,
      onRetry: (attempt, error) =>
        this.logger.warn?.("ai.generateProposal.retry", { attempt, promptVersion: prompt.version, error: String(error) }),
    });

    const warnings = scanForFabrication(data.markdown, context);
    if (warnings.length) {
      this.logger.warn?.("ai.generateProposal.fabricationSuspected", { warnings });
    }

    return { data, warnings };
  }

  async refineProposal(
    proposal: ProposalOutput,
    command: RefinementCommand,
    context: ProposalContext = {},
    customInstruction?: string
  ): Promise<WithWarnings<ProposalOutput>> {
    if (command === "custom" && !customInstruction?.trim()) {
      throw new InsufficientInputError("Tell the AI what to change before refining.");
    }

    const prompt = refineProposalPrompt(proposal, command, context, customInstruction);
    this.logger.info?.("ai.refineProposal.start", { promptVersion: prompt.version, command });

    const data = await runStructuredPrompt(ProposalOutputSchema, {
      provider: this.provider,
      prompt,
      onRetry: (attempt, error) =>
        this.logger.warn?.("ai.refineProposal.retry", { attempt, promptVersion: prompt.version, error: String(error) }),
    });

    const warnings = scanForFabrication(data.markdown, context);
    if (warnings.length) {
      this.logger.warn?.("ai.refineProposal.fabricationSuspected", { warnings });
    }

    return { data, warnings };
  }
}
