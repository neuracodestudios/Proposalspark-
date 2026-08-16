import { ArrowUpRight, Clock3, FileCheck2, Send } from 'lucide-react';
import type { SavedProposal } from '../types';

export function Dashboard({
  proposals,
  onNew,
  onOpen,
}: {
  proposals: SavedProposal[];
  onNew: () => void;
  onOpen: (id: string) => void;
}) {
  const sent = proposals.filter((p) => p.status === 'Sent' || p.status === 'Won').length;
  const draft = proposals.filter((p) => p.status === 'Draft').length;

  return (
    <main className="main">
      <header className="top">
        <div>
          <p className="eyebrow">WORKSPACE</p>
          <h1>Good afternoon.</h1>
          <p className="muted">Turn a client brief into a proposal worth sending.</p>
        </div>
        <button className="primary" onClick={onNew}>
          Create proposal <ArrowUpRight size={17} />
        </button>
      </header>
      <section className="stats">
        <Stat icon={<FileCheck2 />} label="Total proposals" value={proposals.length} />
        <Stat icon={<Clock3 />} label="Drafts" value={draft} />
        <Stat icon={<Send />} label="Sent / Won" value={sent} />
      </section>
      <section className="grid-2">
        <div className="panel">
          <div className="panel-title">
            <div>
              <h2>Recent proposals</h2>
              <p>Latest work across your workspace</p>
            </div>
          </div>
          <div className="proposal-list">
            {proposals.length === 0 && <p className="muted">No proposals yet. Paste a brief to create your first one.</p>}
            {proposals.slice(0, 6).map((p) => (
              <div className="proposal-row" key={p.id} onClick={() => onOpen(p.id)} role="button" tabIndex={0}>
                <div className="proposal-icon">
                  <FileCheck2 size={18} />
                </div>
                <div className="grow">
                  <b>{p.title}</b>
                  <span>{p.client}</span>
                </div>
                <span className={`status ${p.status.toLowerCase()}`}>{p.status}</span>
              </div>
            ))}
          </div>
        </div>
        <div className="panel spotlight">
          <p className="eyebrow">SPARK ENGINE</p>
          <h2>Write less. Win more.</h2>
          <p>Paste the client's brief. ProposalSpark analyzes it, drafts a proposal grounded in what was actually said, and lets you refine it before sending.</p>
          <div className="spark-points">
            <span>01 <b>Brief</b></span>
            <span>02 <b>Analyze</b></span>
            <span>03 <b>Generate</b></span>
            <span>04 <b>Refine</b></span>
          </div>
          <button className="primary wide" onClick={onNew}>Start with a brief</button>
        </div>
      </section>
    </main>
  );
}

function Stat({ icon, label, value }: { icon: React.ReactNode; label: string; value: string | number }) {
  return (
    <div className="stat">
      <div className="stat-icon">{icon}</div>
      <div>
        <span>{label}</span>
        <strong>{value}</strong>
      </div>
    </div>
  );
}
