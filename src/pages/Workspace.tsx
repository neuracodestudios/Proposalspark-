import { useState } from 'react';
import { Sparkles, ArrowRight, Save, Loader2 } from 'lucide-react';
import { aiService } from '../ai/service';
import { localProposalRepository } from '../lib/repository';
import { ProposalEditor } from '../components/ProposalEditor';
import { RefinementToolbar } from '../components/RefinementToolbar';
import { ExportBar } from '../components/ExportBar';
import type { BriefAnalysis, ProposalContext, ProposalOutput, RefinementCommand, SavedProposal } from '../types';
import type { FabricationWarning } from '../ai/core/guard';

type Step = 'brief' | 'analysis' | 'proposal';

export function Workspace({ onSaved }: { onSaved: (p: SavedProposal) => void }) {
  const [step, setStep] = useState<Step>('brief');
  const [brief, setBrief] = useState('');
  const [context, setContext] = useState<ProposalContext>({});
  const [analysis, setAnalysis] = useState<BriefAnalysis | null>(null);
  const [proposal, setProposal] = useState<ProposalOutput | null>(null);
  const [warnings, setWarnings] = useState<FabricationWarning[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  const updateContext = (k: keyof ProposalContext, v: string) => setContext((c) => ({ ...c, [k]: v }));

  const runAnalyze = async () => {
    setBusy(true);
    setError(null);
    try {
      const result = await aiService.analyzeBrief(brief, context);
      setAnalysis(result);
      setStep('analysis');
    } catch (e: any) {
      setError(e?.message ?? 'Could not analyze the brief.');
    } finally {
      setBusy(false);
    }
  };

  const runGenerate = async () => {
    if (!analysis) return;
    setBusy(true);
    setError(null);
    try {
      const { data, warnings } = await aiService.generateProposal(analysis, context, 'detailed');
      setProposal(data);
      setWarnings(warnings);
      setStep('proposal');
    } catch (e: any) {
      setError(e?.message ?? 'Could not generate the proposal.');
    } finally {
      setBusy(false);
    }
  };

  const runRefine = async (command: RefinementCommand, customInstruction?: string) => {
    if (!proposal) return;
    setBusy(true);
    setError(null);
    try {
      const { data, warnings } = await aiService.refineProposal(proposal, command, context, customInstruction);
      setProposal(data);
      setWarnings(warnings);
    } catch (e: any) {
      setError(e?.message ?? 'Refinement failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleSave = () => {
    if (!proposal || !analysis) return;
    const now = new Date().toISOString();
    const record: SavedProposal = {
      id: crypto.randomUUID(),
      title: `${context.clientName ? `${context.clientName} — ` : ''}Proposal`,
      client: context.clientName || 'Unspecified client',
      createdAt: now,
      updatedAt: now,
      status: 'Draft',
      briefText: brief,
      context,
      analysis,
      proposal,
      mode: proposal.mode,
    };
    localProposalRepository.save(record);
    setSaved(true);
    onSaved(record);
  };

  return (
    <main className="main">
      <header className="top">
        <div>
          <p className="eyebrow">NEW PROPOSAL</p>
          <h1>Paste brief → Understand → Generate → Refine → Send</h1>
          <p className="muted">Paste the client's brief. Everything downstream is grounded in what's actually there.</p>
        </div>
      </header>

      {error && <div className="error-banner">{error}</div>}

      {step === 'brief' && (
        <div className="panel">
          <label className="field-label">Client brief</label>
          <textarea
            className="brief-textarea"
            value={brief}
            onChange={(e) => setBrief(e.target.value)}
            placeholder="Paste the client's message or project brief here..."
            rows={8}
          />
          <div className="context-grid">
            <label>
              Client name
              <input value={context.clientName ?? ''} onChange={(e) => updateContext('clientName', e.target.value)} />
            </label>
            <label>
              Your name
              <input value={context.yourName ?? ''} onChange={(e) => updateContext('yourName', e.target.value)} />
            </label>
            <label>
              Your expertise (only what you actually have — never fabricated)
              <input
                value={context.yourExpertise ?? ''}
                onChange={(e) => updateContext('yourExpertise', e.target.value)}
                placeholder="e.g. 5 years building Shopify storefronts"
              />
            </label>
            <label>
              Hourly rate (optional)
              <input value={context.hourlyRate ?? ''} onChange={(e) => updateContext('hourlyRate', e.target.value)} />
            </label>
          </div>
          <div className="step-actions">
            <button className="primary" disabled={busy || brief.trim().length < 20} onClick={runAnalyze}>
              {busy ? <Loader2 className="spin" size={16} /> : <Sparkles size={16} />}
              {busy ? 'Analyzing…' : 'Analyze brief'}
            </button>
          </div>
        </div>
      )}

      {step === 'analysis' && analysis && (
        <div className="panel">
          <h2>What I found in the brief</h2>
          <dl className="analysis-grid">
            <dt>Client goal</dt>
            <dd>{analysis.clientGoal}</dd>
            <dt>Problem</dt>
            <dd>{analysis.problem}</dd>
            <dt>Requirements</dt>
            <dd>{analysis.requirements.join(', ') || '—'}</dd>
            <dt>Timeline</dt>
            <dd>{analysis.timeline || 'Not specified'}</dd>
            <dt>Budget</dt>
            <dd>{analysis.budget || 'Not specified'}</dd>
            <dt>Missing information</dt>
            <dd>{analysis.missingInformation.join('; ') || 'None flagged'}</dd>
            <dt>Scope risks</dt>
            <dd>{analysis.risks.join('; ')}</dd>
            <dt>Pricing (estimate only)</dt>
            <dd>
              Competitive {analysis.pricing.competitive} · Recommended {analysis.pricing.recommended} · Premium{' '}
              {analysis.pricing.premium}
              <br />
              <span className="muted small">{analysis.pricing.reasoning}</span>
            </dd>
          </dl>
          <div className="step-actions">
            <button className="secondary" onClick={() => setStep('brief')}>
              Back
            </button>
            <button className="primary" disabled={busy} onClick={runGenerate}>
              {busy ? <Loader2 className="spin" size={16} /> : <ArrowRight size={16} />}
              {busy ? 'Writing proposal…' : 'Generate proposal'}
            </button>
          </div>
        </div>
      )}

      {step === 'proposal' && proposal && (
        <div className="panel">
          <h2>Review &amp; refine</h2>
          <ProposalEditor proposal={proposal} onChange={setProposal} warnings={warnings} />
          <RefinementToolbar busy={busy} onRefine={runRefine} />
          <div className="step-actions">
            <ExportBar proposal={proposal} filename={context.clientName || 'proposal'} />
            <button className="primary" onClick={handleSave} disabled={saved}>
              <Save size={16} /> {saved ? 'Saved' : 'Save to library'}
            </button>
          </div>
        </div>
      )}
    </main>
  );
}
