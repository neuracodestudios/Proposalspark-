import type { BriefAnalysis, ProposalContext, ProposalMode, ProposalOutput } from '../ai/core/schemas';

export type ProposalStatus = 'Draft' | 'Sent' | 'Won' | 'Lost';

/**
 * A saved proposal in the library. Distinct from ProposalOutput (the raw AI
 * shape) — this is the persisted record: AI output + editing state + status.
 */
export interface SavedProposal {
  id: string;
  title: string;
  client: string;
  createdAt: string;
  updatedAt: string;
  status: ProposalStatus;
  briefText: string;
  context: ProposalContext;
  analysis: BriefAnalysis;
  proposal: ProposalOutput;
  mode: ProposalMode;
}

export type {
  BriefAnalysis,
  ProposalContext,
  ProposalMode,
  ProposalOutput,
  RefinementCommand,
} from '../ai/core/schemas';
