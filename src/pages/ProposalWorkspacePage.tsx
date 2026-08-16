import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Button, Card, Input, Select, Textarea } from "../design-system/Primitives";
import { LoadingState, useToast } from "../design-system/Feedback";
import { proposalRepository } from "../storage/proposalStorage";
import { settingsRepository } from "../storage/userStorage";
import { aiService } from "../ai/activeService";
import type { RefinementCommand, ProposalOutput, ProposalSection } from "../ai/schemas";
import type { SavedProposal, ProposalVersion, ProposalStatus } from "../types/models";

const REFINE_ACTIONS: { id: RefinementCommand; label: string }[] = [
  { id: "make_more_persuasive", label: "More persuasive" },
  { id: "strengthen_opening", label: "Strengthen opening" },
  { id: "focus_on_roi", label: "Focus on ROI" },
  { id: "make_more_concise", label: "More concise" },
  { id: "make_more_professional", label: "Sound more senior" },
  { id: "make_more_conversational", label: "More conversational" },
  { id: "add_milestones", label: "Add milestones" },
  { id: "improve_cta", label: "Improve CTA" },
  { id: "remove_generic_language", label: "Reduce generic language" },
];

function rebuildMarkdown(sections: ProposalSection[]): string {
  return sections.map((s) => `## ${s.title}\n\n${s.content}`).join("\n\n");
}

export function ProposalWorkspacePage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { push } = useToast();

  const [proposal, setProposal] = useState<SavedProposal | null>(null);
  const [sections, setSections] = useState<ProposalSection[]>([]);
  const [refining, setRefining] = useState(false);
  const [customInstruction, setCustomInstruction] = useState("");
  const [dirty, setDirty] = useState(false);
  const [exportingDocx, setExportingDocx] = useState(false);
  const [providerName, setProviderName] = useState<string | undefined>();

  useEffect(() => {
    settingsRepository.get().then((s) => setProviderName(s.name));
  }, []);

  useEffect(() => {
    if (!id) return;
    proposalRepository.getById(id).then((p) => {
      setProposal(p);
      if (p) {
        const current = p.versions.find((v) => v.id === p.currentVersionId) ?? p.versions[0];
        setSections(current.output.sections);
      }
    });
  }, [id]);

  if (!proposal) {
    return (
      <div className="max-w-3xl mx-auto px-5 py-10">
        <p className="text-[13.5px] text-[var(--text-dim)]">Loading proposal…</p>
      </div>
    );
  }

  const currentVersion = proposal.versions.find((v) => v.id === proposal.currentVersionId)!;

  function updateSectionField(idx: number, field: "title" | "content", value: string) {
    setSections((prev) => prev.map((s, i) => (i === idx ? { ...s, [field]: value } : s)));
    setDirty(true);
  }

  function deleteSection(idx: number) {
    setSections((prev) => prev.filter((_, i) => i !== idx));
    setDirty(true);
  }

  function addSection() {
    setSections((prev) => [
      ...prev,
      { id: crypto.randomUUID(), type: "custom", title: "New Section", content: "" },
    ]);
    setDirty(true);
  }

  async function persist(updated: SavedProposal) {
    setProposal(updated);
    await proposalRepository.update(updated);
  }

  async function saveManualEdit() {
    if (!proposal) return;
    const output: ProposalOutput = { mode: currentVersion.output.mode, sections, markdown: rebuildMarkdown(sections) };
    const newVersion: ProposalVersion = {
      id: crypto.randomUUID(),
      label: "Manual edit",
      output,
      createdAt: new Date().toISOString(),
    };
    const updated: SavedProposal = {
      ...proposal,
      versions: [...proposal.versions, newVersion],
      currentVersionId: newVersion.id,
      updatedAt: new Date().toISOString(),
    };
    await persist(updated);
    setDirty(false);
    push("Changes saved as a new version", "success");
  }

  async function runRefinement(command: RefinementCommand, label: string) {
    if (!proposal) return;
    setRefining(true);
    try {
      const currentOutput: ProposalOutput = { mode: currentVersion.output.mode, sections, markdown: rebuildMarkdown(sections) };
      const settings = await settingsRepository.get();
      const context = { yourName: settings.name, yourExpertise: settings.skills, hourlyRate: settings.defaultRate };
      const { data, warnings } = await aiService.refineProposal(
        currentOutput,
        command,
        context,
        command === "custom" ? customInstruction : undefined
      );
      const newVersion: ProposalVersion = {
        id: crypto.randomUUID(),
        label,
        output: data,
        createdAt: new Date().toISOString(),
      };
      const updated: SavedProposal = {
        ...proposal,
        versions: [...proposal.versions, newVersion],
        currentVersionId: newVersion.id,
        updatedAt: new Date().toISOString(),
      };
      await persist(updated);
      setSections(data.sections);
      setDirty(false);
      setCustomInstruction("");
      if (warnings.length) push(`Revised — ${warnings.length} flagged claim(s) to review`, "default");
      else push("Proposal revised", "success");
    } catch {
      push("Refinement failed — proposal unchanged", "error");
    } finally {
      setRefining(false);
    }
  }

  function restoreVersion(v: ProposalVersion) {
    if (!proposal) return;
    setSections(v.output.sections);
    setDirty(false);
    persist({ ...proposal, currentVersionId: v.id, updatedAt: new Date().toISOString() });
    push(`Restored: ${v.label}`, "default");
  }

  async function setStatus(status: ProposalStatus) {
    if (!proposal) return;
    await persist({ ...proposal, status, updatedAt: new Date().toISOString() });
  }

  const fullMarkdown = rebuildMarkdown(sections);

  async function copyToClipboard() {
    await navigator.clipboard.writeText(fullMarkdown);
    push("Copied to clipboard", "success");
  }

  function downloadMarkdown() {
    const blob = new Blob([fullMarkdown], { type: "text/markdown" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    const safeTitle = (proposal?.title ?? "proposal").replace(/[^a-z0-9]+/gi, "-").toLowerCase();
    a.download = `${safeTitle || "proposal"}.md`;
    a.click();
    URL.revokeObjectURL(url);
  }

  function printPdf() {
    window.print();
  }

  async function exportDocx() {
    if (!proposal) return;
    setExportingDocx(true);
    try {
      const { downloadProposalDocx } = await import("../export/exportDocx");
      await downloadProposalDocx({
        title: proposal.title,
        clientName: proposal.clientName,
        providerName,
        sections,
      });
      push("Downloaded .docx", "success");
    } catch {
      push("Couldn't generate the Word document", "error");
    } finally {
      setExportingDocx(false);
    }
  }

  return (
    <div className="max-w-6xl mx-auto px-5 py-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-6 gap-3">
        <div className="min-w-0">
          <button
            onClick={() => navigate("/app/proposals")}
            className="mono text-[11px] text-[var(--text-faint)] hover:text-[var(--text-dim)] mb-1"
          >
            ← All proposals
          </button>
          <h1 className="text-[20px] font-semibold truncate">{proposal.title}</h1>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <Select value={proposal.status} onChange={(e) => setStatus(e.target.value as ProposalStatus)} className="w-32">
            <option value="draft">Draft</option>
            <option value="sent">Sent</option>
            <option value="won">Won</option>
            <option value="lost">Lost</option>
          </Select>
          <Button variant="secondary" onClick={copyToClipboard}>
            Copy
          </Button>
          <Button variant="secondary" onClick={downloadMarkdown}>
            Export .md
          </Button>
          <Button variant="secondary" onClick={exportDocx} loading={exportingDocx}>
            Export .docx
          </Button>
          <Button variant="secondary" onClick={printPdf}>
            Print / PDF
          </Button>
          {dirty && (
            <Button variant="primary" onClick={saveManualEdit}>
              Save changes
            </Button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[280px_1fr_260px] gap-5">
        {/* Original brief */}
        <Card className="p-4 h-fit lg:sticky lg:top-20">
          <h3 className="mono text-[11px] uppercase tracking-wider text-[var(--text-faint)] mb-2">Client Brief</h3>
          <p className="text-[12.5px] text-[var(--text-dim)] leading-relaxed whitespace-pre-wrap max-h-[60vh] overflow-y-auto">
            {proposal.originalBrief}
          </p>
        </Card>

        {/* Editable proposal */}
        <div className="space-y-4">
          {refining && (
            <Card className="p-5">
              <LoadingState steps={["Rewriting proposal…", "Applying your instruction…"]} />
            </Card>
          )}
          {!refining &&
            sections.map((section, idx) => (
              <Card key={section.id} className="p-4">
                <div className="flex items-center justify-between mb-2 gap-2">
                  <Input
                    value={section.title}
                    onChange={(e) => updateSectionField(idx, "title", e.target.value)}
                    className="font-semibold text-[14px] border-none bg-transparent px-0"
                  />
                  <button
                    onClick={() => deleteSection(idx)}
                    className="mono text-[11px] text-[var(--text-faint)] hover:text-[var(--danger)] shrink-0"
                  >
                    Remove
                  </button>
                </div>
                <Textarea
                  rows={5}
                  value={section.content}
                  onChange={(e) => updateSectionField(idx, "content", e.target.value)}
                />
              </Card>
            ))}
          {!refining && (
            <button
              onClick={addSection}
              className="mono text-[12px] text-[var(--accent-soft)] hover:underline"
            >
              + Add section
            </button>
          )}
        </div>

        {/* Refinement + versions */}
        <div className="space-y-5">
          <Card className="p-4">
            <h3 className="mono text-[11px] uppercase tracking-wider text-[var(--text-faint)] mb-3">AI Refinement</h3>
            <div className="flex flex-col gap-1.5">
              {REFINE_ACTIONS.map((a) => (
                <button
                  key={a.id}
                  disabled={refining}
                  onClick={() => runRefinement(a.id, a.label)}
                  className="text-left text-[12.5px] px-2.5 py-1.5 rounded-[6px] text-[var(--text-dim)] hover:bg-[var(--bg-hover)] hover:text-[var(--text)] disabled:opacity-40 transition-colors"
                >
                  {a.label}
                </button>
              ))}
            </div>
            <div className="mt-3 pt-3 border-t border-[var(--border)]">
              <Textarea
                rows={2}
                placeholder="Custom instruction…"
                value={customInstruction}
                onChange={(e) => setCustomInstruction(e.target.value)}
              />
              <Button
                variant="secondary"
                className="w-full mt-2"
                disabled={refining || !customInstruction.trim()}
                onClick={() => runRefinement("custom", "Custom instruction")}
              >
                Apply
              </Button>
            </div>
          </Card>

          <Card className="p-4">
            <h3 className="mono text-[11px] uppercase tracking-wider text-[var(--text-faint)] mb-3">Version History</h3>
            <div className="flex flex-col gap-1.5">
              {[...proposal.versions].reverse().map((v) => (
                <button
                  key={v.id}
                  onClick={() => restoreVersion(v)}
                  className={`text-left px-2.5 py-2 rounded-[6px] text-[12.5px] transition-colors ${
                    v.id === proposal.currentVersionId
                      ? "bg-[var(--accent)]/10 text-[var(--accent-soft)] border border-[var(--accent)]/30"
                      : "text-[var(--text-dim)] hover:bg-[var(--bg-hover)] hover:text-[var(--text)]"
                  }`}
                >
                  {v.label}
                </button>
              ))}
            </div>
          </Card>
        </div>
      </div>

      {/* Print-only clean layout, honest replacement for a real PDF renderer */}
      <div id="print-area" className="hidden">
        <h1>{proposal.title}</h1>
        {proposal.clientName && <p>Client: {proposal.clientName}</p>}
        <p>Date: {new Date().toLocaleDateString()}</p>
        {sections.map((s) => (
          <div key={s.id}>
            <h2>{s.title}</h2>
            <p style={{ whiteSpace: "pre-wrap" }}>{s.content}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
