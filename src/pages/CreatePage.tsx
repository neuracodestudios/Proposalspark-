import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Button, Card, Textarea, Select } from "../design-system/Primitives";
import { EmptyState, LoadingState, useToast } from "../design-system/Feedback";
import { PriceCard, RiskList, InfoList } from "../design-system/ProposalComponents";
import { aiService, AI_PROVIDER_NAME, IS_LIVE_PROVIDER } from "../ai/activeService";
import type { BriefAnalysis, ProposalMode } from "../ai/schemas";
import { InsufficientInputError } from "../ai/errors";
import { proposalRepository } from "../storage/proposalStorage";
import { settingsRepository } from "../storage/userStorage";
import type { SavedProposal, ProposalVersion } from "../types/models";

const EXAMPLE_BRIEF =
  "Hi, I run a small skincare brand and need help with my Shopify store. Checkout conversion is low on mobile and I'd like it connected to Klaviyo for abandoned cart emails. Looking to get this done in the next 3 weeks. Budget is flexible for the right person.";

type Stage = "input" | "analyzing" | "analysis" | "generating";

export function CreatePage() {
  const navigate = useNavigate();
  const { push } = useToast();
  const [brief, setBrief] = useState("");
  const [stage, setStage] = useState<Stage>("input");
  const [analysis, setAnalysis] = useState<BriefAnalysis | null>(null);
  const [mode, setMode] = useState<ProposalMode>("detailed");
  const [error, setError] = useState<string | null>(null);

  async function handleAnalyze() {
    setError(null);
    setStage("analyzing");
    try {
      const settings = await settingsRepository.get();
      const result = await aiService.analyzeBrief(brief, {
        yourName: settings.name,
        yourExpertise: settings.skills,
        hourlyRate: settings.defaultRate,
      });
      setAnalysis(result);
      setStage("analysis");
    } catch (e) {
      setStage("input");
      if (e instanceof InsufficientInputError) {
        setError(e.message);
      } else {
        setError("Couldn't analyze that brief. Your text is still here — try again.");
      }
    }
  }

  async function handleGenerate() {
    if (!analysis) return;
    setStage("generating");
    setError(null);
    try {
      const settings = await settingsRepository.get();
      const context = {
        yourName: settings.name,
        yourExpertise: settings.skills,
        hourlyRate: settings.defaultRate,
      };
      const { data, warnings } = await aiService.generateProposal(analysis, context, mode);

      const now = new Date().toISOString();
      const version: ProposalVersion = {
        id: crypto.randomUUID(),
        label: "Original generation",
        output: data,
        createdAt: now,
      };
      const proposal: SavedProposal = {
        id: crypto.randomUUID(),
        title: analysis.clientGoal.slice(0, 60) || "Untitled proposal",
        status: "draft",
        createdAt: now,
        updatedAt: now,
        originalBrief: brief,
        analysis,
        mode,
        currentVersionId: version.id,
        versions: [version],
      };
      await proposalRepository.create(proposal);
      if (warnings.length) {
        push(`Generated with ${warnings.length} flagged claim(s) to review`, "default");
      } else {
        push("Proposal generated", "success");
      }
      navigate(`/app/proposals/${proposal.id}`);
    } catch {
      setStage("analysis");
      setError("Couldn't generate the proposal. Your analysis is still here — try again.");
    }
  }

  return (
    <div className="max-w-3xl mx-auto px-5 py-10">
      <h1 className="text-[26px] font-semibold mb-1.5">New proposal</h1>
      <p className="text-[13.5px] text-[var(--text-dim)] mb-3">
        Paste the client's brief. ProposalSpark figures out the rest.
      </p>
      <div className="flex items-center gap-1.5 mb-8">
        <span
          className="inline-block w-1.5 h-1.5 rounded-full"
          style={{ background: IS_LIVE_PROVIDER ? "var(--success)" : "var(--warning)" }}
        />
        <span className="mono text-[10.5px] text-[var(--text-faint)]">
          AI engine: {AI_PROVIDER_NAME}
        </span>
      </div>

      {stage === "input" && (
        <Card className="p-5">
          <Textarea
            rows={10}
            value={brief}
            onChange={(e) => setBrief(e.target.value)}
            placeholder="Paste the client's job post, email, WhatsApp message, or project brief here…"
          />
          <div className="flex items-center justify-between mt-3">
            <div className="flex items-center gap-3">
              <span className="mono text-[11px] text-[var(--text-faint)]">{brief.length} characters</span>
              <button
                className="mono text-[11px] text-[var(--accent-soft)] hover:underline"
                onClick={() => setBrief(EXAMPLE_BRIEF)}
              >
                Use example brief
              </button>
              {brief && (
                <button
                  className="mono text-[11px] text-[var(--text-faint)] hover:text-[var(--text-dim)]"
                  onClick={() => setBrief("")}
                >
                  Clear
                </button>
              )}
            </div>
            <Button variant="primary" onClick={handleAnalyze} disabled={brief.trim().length < 20}>
              Analyze Brief
            </Button>
          </div>
          {error && <p className="text-[12.5px] text-[var(--danger)] mt-3">{error}</p>}
        </Card>
      )}

      {stage === "analyzing" && (
        <Card className="p-5">
          <LoadingState steps={["Reading the brief…", "Identifying requirements…", "Checking scope…", "Estimating pricing…"]} />
        </Card>
      )}

      {(stage === "analysis" || stage === "generating") && analysis && (
        <div className="fade-in space-y-5">
          <Card className="p-5">
            <SectionTitle>Client Objective</SectionTitle>
            <p className="text-[13.5px] text-[var(--text)] leading-relaxed mb-4">{analysis.clientGoal}</p>

            <SectionTitle>Requirements</SectionTitle>
            <InfoList items={analysis.requirements} />

            <div className="h-4" />
            <SectionTitle>Deliverables</SectionTitle>
            <InfoList items={analysis.deliverables} />

            {analysis.risks.length > 0 && (
              <>
                <div className="h-4" />
                <SectionTitle>Scope Risks</SectionTitle>
                <RiskList risks={analysis.risks} />
              </>
            )}

            {analysis.missingInformation.length > 0 && (
              <>
                <div className="h-4" />
                <SectionTitle>Missing Information</SectionTitle>
                <InfoList items={analysis.missingInformation} />
              </>
            )}
          </Card>

          <Card className="p-5">
            <SectionTitle>Pricing Recommendation</SectionTitle>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-3">
              <PriceCard label="Competitive" amount={analysis.pricing.competitive} />
              <PriceCard label="Recommended" amount={analysis.pricing.recommended} highlighted />
              <PriceCard label="Premium" amount={analysis.pricing.premium} />
            </div>
            <p className="text-[12.5px] text-[var(--text-faint)] leading-relaxed">{analysis.pricing.reasoning}</p>
          </Card>

          <Card className="p-5">
            <div className="flex items-center justify-between mb-3">
              <SectionTitle>Proposal Format</SectionTitle>
            </div>
            <Select value={mode} onChange={(e) => setMode(e.target.value as ProposalMode)} className="max-w-xs">
              <option value="detailed">Detailed</option>
              <option value="short">Concise</option>
              <option value="marketplace">Marketplace (Upwork/Fiverr)</option>
              <option value="email">Email</option>
              <option value="sow">Statement of Work</option>
            </Select>
          </Card>

          {stage === "generating" ? (
            <Card className="p-5">
              <LoadingState steps={["Structuring the proposal…", "Building the approach…", "Finalizing the language…"]} />
            </Card>
          ) : (
            <div className="flex justify-end gap-2">
              <Button variant="ghost" onClick={() => setStage("input")}>
                Back to brief
              </Button>
              <Button variant="primary" onClick={handleGenerate}>
                Generate Proposal
              </Button>
            </div>
          )}
          {error && <p className="text-[12.5px] text-[var(--danger)]">{error}</p>}
        </div>
      )}

      {stage === "input" && !brief && (
        <div className="mt-6">
          <EmptyState
            title="No brief yet"
            description="Paste a real client brief above, or try the example to see how ProposalSpark works."
          />
        </div>
      )}
    </div>
  );
}

function SectionTitle({ children }: { children: React.ReactNode }) {
  return <h3 className="mono text-[11px] uppercase tracking-wider text-[var(--text-faint)] mb-2">{children}</h3>;
}
