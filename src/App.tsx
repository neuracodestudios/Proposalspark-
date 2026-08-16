import { useEffect, useState } from 'react';
import { Sidebar } from './components/Sidebar';
import { FeedbackWidget } from './components/FeedbackWidget';
import { Dashboard } from './pages/Dashboard';
import { Proposals } from './pages/Proposals';
import { Workspace } from './pages/Workspace';
import { ProposalDetail } from './pages/ProposalDetail';
import { localProposalRepository } from './lib/repository';
import type { SavedProposal } from './types';
import './styles.css';

type Page = 'dashboard' | 'proposals' | 'workspace' | 'detail';

export default function App() {
  const [page, setPage] = useState<Page>('dashboard');
  const [proposals, setProposals] = useState<SavedProposal[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const refresh = () => setProposals(localProposalRepository.list());

  useEffect(() => {
    refresh();
  }, []);

  const openDetail = (id: string) => {
    setSelectedId(id);
    setPage('detail');
  };

  const selected = selectedId ? proposals.find((p) => p.id === selectedId) : undefined;

  return (
    <div className="app">
      <Sidebar page={page === 'detail' ? 'proposals' : page} setPage={(p) => setPage(p as Page)} onNew={() => setPage('workspace')} />
      {page === 'dashboard' && (
        <Dashboard proposals={proposals} onNew={() => setPage('workspace')} onOpen={openDetail} />
      )}
      {page === 'proposals' && (
        <Proposals proposals={proposals} onNew={() => setPage('workspace')} onOpen={openDetail} />
      )}
      {page === 'workspace' && (
        <Workspace
          onSaved={(p) => {
            refresh();
            setSelectedId(p.id);
            setPage('detail');
          }}
        />
      )}
      {page === 'detail' && selected && (
        <ProposalDetail
          record={selected}
          onChanged={refresh}
          onDeleted={() => {
            refresh();
            setPage('proposals');
          }}
          onBack={() => setPage('proposals')}
        />
      )}
      {page === 'detail' && !selected && (
        <main className="main">
          <p className="muted">Proposal not found.</p>
        </main>
      )}
      <FeedbackWidget />
    </div>
  );
}
