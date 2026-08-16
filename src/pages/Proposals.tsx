import { Search, Plus, FileText } from 'lucide-react';
import { useMemo, useState } from 'react';
import type { SavedProposal } from '../types';

export function Proposals({
  proposals,
  onNew,
  onOpen,
}: {
  proposals: SavedProposal[];
  onNew: () => void;
  onOpen: (id: string) => void;
}) {
  const [q, setQ] = useState('');
  const shown = useMemo(
    () => proposals.filter((p) => (p.title + p.client).toLowerCase().includes(q.toLowerCase())),
    [proposals, q]
  );

  return (
    <main className="main">
      <header className="top">
        <div>
          <p className="eyebrow">LIBRARY</p>
          <h1>Proposals</h1>
          <p className="muted">Every pitch, draft and commercial conversation in one place.</p>
        </div>
        <button className="primary" onClick={onNew}>
          <Plus size={17} /> New proposal
        </button>
      </header>
      <div className="panel">
        <div className="toolbar">
          <div className="search">
            <Search size={17} />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search proposals..." />
          </div>
          <span className="count">{shown.length} proposals</span>
        </div>
        <div className="table">
          <div className="tr th">
            <span>Proposal</span>
            <span>Client</span>
            <span>Updated</span>
            <span>Status</span>
          </div>
          {shown.map((p) => (
            <div className="tr" key={p.id} onClick={() => onOpen(p.id)} role="button" tabIndex={0}>
              <div className="prop-cell">
                <div className="proposal-icon">
                  <FileText size={17} />
                </div>
                <div>
                  <b>{p.title}</b>
                  <span>{new Date(p.updatedAt).toLocaleDateString()}</span>
                </div>
              </div>
              <span>{p.client}</span>
              <span>{new Date(p.updatedAt).toLocaleDateString()}</span>
              <span className={`status ${p.status.toLowerCase()}`}>{p.status}</span>
            </div>
          ))}
          {shown.length === 0 && <p className="muted" style={{ padding: '20px 6px' }}>No proposals match your search.</p>}
        </div>
      </div>
    </main>
  );
}
