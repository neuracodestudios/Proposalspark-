import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Badge, Button, Input } from "../design-system/Primitives";
import { EmptyState, useToast } from "../design-system/Feedback";
import { proposalRepository } from "../storage/proposalStorage";
import type { ProposalStatus, SavedProposal } from "../types/models";

const STATUS_TONE: Record<ProposalStatus, "neutral" | "accent" | "success" | "danger"> = {
  draft: "neutral",
  sent: "accent",
  won: "success",
  lost: "danger",
};

export function LibraryPage() {
  const [proposals, setProposals] = useState<SavedProposal[]>([]);
  const [query, setQuery] = useState("");
  const { push } = useToast();

  async function refresh() {
    setProposals(await proposalRepository.getAll());
  }

  useEffect(() => {
    refresh();
  }, []);

  const filtered = proposals.filter((p) =>
    `${p.title} ${p.clientName ?? ""}`.toLowerCase().includes(query.toLowerCase())
  );

  async function duplicate(p: SavedProposal) {
    const now = new Date().toISOString();
    const copy: SavedProposal = {
      ...p,
      id: crypto.randomUUID(),
      title: `${p.title} (copy)`,
      status: "draft",
      createdAt: now,
      updatedAt: now,
    };
    await proposalRepository.create(copy);
    push("Duplicated");
    refresh();
  }

  async function remove(p: SavedProposal) {
    if (!confirm(`Delete "${p.title}"? This can't be undone.`)) return;
    await proposalRepository.delete(p.id);
    push("Deleted");
    refresh();
  }

  async function rename(p: SavedProposal) {
    const title = prompt("New title", p.title);
    if (!title) return;
    await proposalRepository.update({ ...p, title, updatedAt: new Date().toISOString() });
    refresh();
  }

  return (
    <div className="max-w-4xl mx-auto px-5 py-10">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-[24px] font-semibold">Proposals</h1>
        <Link to="/app">
          <Button variant="primary">New Proposal</Button>
        </Link>
      </div>

      <Input
        placeholder="Search proposals…"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        className="mb-5 max-w-sm"
      />

      {filtered.length === 0 ? (
        <EmptyState
          title={proposals.length === 0 ? "No proposals yet" : "No matches"}
          description={
            proposals.length === 0
              ? "Create your first proposal from a client brief."
              : "Try a different search term."
          }
          action={
            proposals.length === 0 ? (
              <Link to="/app">
                <Button variant="primary">Create a proposal</Button>
              </Link>
            ) : undefined
          }
        />
      ) : (
        <div className="divide-y divide-[var(--border)] border border-[var(--border)] rounded-[var(--radius)] overflow-hidden">
          {filtered.map((p) => (
            <div key={p.id} className="flex items-center justify-between px-4 py-3.5 bg-[var(--bg-panel)] hover:bg-[var(--bg-hover)] transition-colors">
              <Link to={`/app/proposals/${p.id}`} className="min-w-0 flex-1">
                <div className="flex items-center gap-2 mb-0.5">
                  <span className="text-[13.5px] font-medium truncate">{p.title}</span>
                  <Badge tone={STATUS_TONE[p.status]}>{p.status}</Badge>
                </div>
                <span className="mono text-[11px] text-[var(--text-faint)]">
                  Updated {new Date(p.updatedAt).toLocaleDateString()} · {p.versions.length} version
                  {p.versions.length === 1 ? "" : "s"}
                </span>
              </Link>
              <div className="flex items-center gap-1 shrink-0 ml-3">
                <Button variant="ghost" onClick={() => rename(p)}>
                  Rename
                </Button>
                <Button variant="ghost" onClick={() => duplicate(p)}>
                  Duplicate
                </Button>
                <Button variant="ghost" onClick={() => remove(p)}>
                  Delete
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
