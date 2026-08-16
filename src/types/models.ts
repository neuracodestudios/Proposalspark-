import type { BriefAnalysis, ProposalOutput, ProposalMode } from "../ai/schemas";

export type ProposalStatus = "draft" | "sent" | "won" | "lost";

export interface ProposalVersion {
  id: string;
  label: string; // e.g. "Original generation", "Strengthened opening"
  output: ProposalOutput;
  createdAt: string;
}

export interface SavedProposal {
  id: string;
  title: string;
  clientName?: string;
  projectType?: string;
  status: ProposalStatus;
  createdAt: string;
  updatedAt: string;
  originalBrief: string;
  analysis?: BriefAnalysis;
  mode: ProposalMode;
  currentVersionId: string;
  versions: ProposalVersion[];
}

export interface UserSettings {
  name?: string;
  business?: string;
  role?: string;
  bio?: string;
  skills?: string;
  experience?: string;
  credentials?: string;
  portfolioUrl?: string;
  currency?: string;
  defaultRate?: string;
  minimumPrice?: string;
  defaultTone?: string;
  defaultLength?: ProposalMode;
}

export const EMPTY_SETTINGS: UserSettings = {
  currency: "USD",
  defaultLength: "detailed",
};
