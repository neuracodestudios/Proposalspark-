import { useState } from 'react';
import { Trash2, Copy as CopyIcon, Pencil } from 'lucide-react';
import { aiService } from '../ai/service';
import { localProposalRepository } from '../lib/repository';
import { ProposalEditor } from '../components/ProposalEditor';
import { RefinementToolbar } from '../components/RefinementToolbar';
import { ExportBar } from '../components/ExportBar';
import type { ProposalStatus, RefinementCommand, SavedProposal } from '../types';
import type { FabricationWarning } from '../ai/core/guard';

const STATUSES: ProposalStatus[] = ['Draft', 'Sent', 'Won', 'Lost'];

export function ProposalDetail({
  record,
  onChanged,
  onDeleted,
  onBack,
}: {
  record: SavedProposal;
  onChanged: () => void;
  onDeleted: () => void;
  onBack: () => void;
}) {
  const [proposal, setProposal] = useState(record.proposal);
  const [warnings, setWarnings] = useState<FabricationWarning[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [title, setTitle] = useState(record.title);
  const [editingTitle, setEditingTitle] = useState(false);

  const persist = (next: typeof proposal) => {
    setProposal(next);
    localProposalRepository.save({ ...record, title, proposal: next, updatedAt: new Date().toISOString() });
    onChanged();
  };

  const runRefine = async (command: RefinementCommand, customInstruction?: string) => {
    setBusy(true);
    setError(null);
    try {
      const { data, warnings } = await aiService.refineProposal(proposal, command, record.context, customInstruction);
      setWarnings(warnings);
      persist(data);
    } catch (e: any) {
      setError(e?.message ?? 'Refinement failed.');
    } finally {
      setBusy(false);
    }
  };

  const commitTitle = () => {
    localProposalRepository.rename(record.id, title.trim() || record.title);
    setEditingTitle(false);
    onChanged();
  };

  const handleDuplicate = () => {
    localProposalRepository.duplicate(record.id);
    onChanged();
  };

  const handleDelete = () => {
    if (confirm('Delete this proposal? This cannot be undone.')) {
      localProposalRepository.remove(record.id);
      onDeleted();
    }
  };

  const handleStatus = (status: ProposalStatus) => {
    localProposalRepository.setStatus(record.id, status);
    onChanged();
  };

  return (
    <main className="main">
      <header className="top">
        <div>
          <button className="text-btn" onClick={onBack}>
            ← Back to proposals
          </button>
          {editingTitle ? (
            <input
              className="title-input"
              value={title}
              autoFocus
              onChange={(e) => setTitle(e.target.value)}
              onBlur={commitTitle}
              onKeyDown={(e) => e.key === 'Enter' && commitTitle()}
            />
          ) : (
            <h1 onClick={() => setEditingTitle(true)} className="editable-title">
              {title} <Pencil size={15} />
            </h1>
          )}
          <p className="muted">{record.client}</p>
        </div>
        <div className="detail-actions">
          <select value={record.status} onChange={(e) => handleStatus(e.target.value as ProposalStatus)}>
            {STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
          <button className="secondary" onClick={handleDuplicate}>
            <CopyIcon size={16} /> Duplicate
          </button>
          <button className="secondary danger" onClick={handleDelete}>
            <Trash2 size={16} /> Delete
          </button>
        </div>
      </header>

      {error && <div className="error-banner">{error}</div>}

      <div className="panel">
        <ProposalEditor proposal={proposal} onChange={persist} warnings={warnings} />
        <RefinementToolbar busy={busy} onRefine={runRefine} />
        <div className="step-actions">
          <ExportBar proposal={proposal} filename={record.client || 'proposal'} />
        </div>
      </div>
    </main>
  );
}
