import { describe, it, expect, vi } from "vitest";
import { AIService } from "../AIService";
import { InsufficientInputError } from "../errors";
import type { ModelProvider } from "../client";
import type { BriefAnalysis, ProposalOutput } from "../schemas";

const validAnalysis: BriefAnalysis = {
  clientGoal: "Improve mobile checkout conversion",
  problem: "Mobile checkout conversion is low",
  requirements: ["Fix mobile checkout"],
  deliverables: ["Klaviyo integration"],
  timeline: "3 weeks",
  budget: "",
  constraints: [],
  risks: [],
  missingInformation: [],
  recommendedScope: ["Audit checkout flow"],
  pricing: { competitive: "$1,800", recommended: "$2,400", premium: "$3,200", reasoning: "Scope-based estimate." },
  proposalStrategy: "Lead with the mobile checkout problem.",
};

const validProposal: ProposalOutput = {
  mode: "detailed",
  sections: [{ id: "opening", type: "opening", title: "Understanding Your Project", content: "Clear opener." }],
  markdown: "## Understanding Your Project\n\nClear opener.",
};

function providerReturning(payload: unknown): ModelProvider {
  return { complete: vi.fn().mockResolvedValue(JSON.stringify(payload)) };
}

describe("AIService.analyzeBrief", () => {
  it("rejects a brief under the minimum length without calling the provider", async () => {
    const provider = providerReturning(validAnalysis);
    const svc = new AIService(provider);
    await expect(svc.analyzeBrief("too short")).rejects.toBeInstanceOf(InsufficientInputError);
    expect(provider.complete).not.toHaveBeenCalled();
  });

  it("rejects an empty brief", async () => {
    const provider = providerReturning(validAnalysis);
    const svc = new AIService(provider);
    await expect(svc.analyzeBrief("")).rejects.toBeInstanceOf(InsufficientInputError);
  });

  it("returns a validated BriefAnalysis for a sufficiently detailed brief", async () => {
    const provider = providerReturning(validAnalysis);
    const svc = new AIService(provider);
    const result = await svc.analyzeBrief(
      "I need a Shopify store fixed up, checkout conversion is low on mobile."
    );
    expect(result.clientGoal).toBe(validAnalysis.clientGoal);
  });
});

describe("AIService.generateProposal", () => {
  it("returns no warnings for clean, unverified-claim-free output", async () => {
    const provider = providerReturning(validProposal);
    const svc = new AIService(provider);
    const { data, warnings } = await svc.generateProposal(validAnalysis, {}, "detailed");
    expect(data.sections).toHaveLength(1);
    expect(warnings).toHaveLength(0);
  });

  it("surfaces fabrication warnings without blocking the result", async () => {
    const fabricated: ProposalOutput = {
      ...validProposal,
      markdown: "I've helped 200+ clients achieve a 400% increase in revenue.",
    };
    const provider = providerReturning(fabricated);
    const svc = new AIService(provider);
    const { data, warnings } = await svc.generateProposal(validAnalysis, {}, "detailed");
    // The AI service flags but never withholds the proposal — the user stays in control.
    expect(data).toBeDefined();
    expect(warnings.length).toBeGreaterThan(0);
  });
});

describe("AIService.refineProposal", () => {
  it("requires a custom instruction when command is 'custom'", async () => {
    const provider = providerReturning(validProposal);
    const svc = new AIService(provider);
    await expect(svc.refineProposal(validProposal, "custom", {}, "")).rejects.toBeInstanceOf(
      InsufficientInputError
    );
    expect(provider.complete).not.toHaveBeenCalled();
  });

  it("proceeds with a non-custom command and no instruction", async () => {
    const provider = providerReturning(validProposal);
    const svc = new AIService(provider);
    const { data } = await svc.refineProposal(validProposal, "make_more_concise", {});
    expect(data.sections).toHaveLength(1);
  });
});
