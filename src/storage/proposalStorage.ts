import type { SavedProposal } from "../types/models";

const KEY = "proposalspark.proposals.v1";

export interface ProposalRepository {
  getAll(): Promise<SavedProposal[]>;
  getById(id: string): Promise<SavedProposal | null>;
  create(proposal: SavedProposal): Promise<void>;
  update(proposal: SavedProposal): Promise<void>;
  delete(id: string): Promise<void>;
}

/**
 * LocalStorage-backed implementation for the MVP. Swappable for a real
 * backend later by writing a second class against this same interface —
 * nothing in the UI should import this class directly (see
 * storage/index.ts), only `ProposalRepository`.
 */
class LocalStorageProposalRepository implements ProposalRepository {
  private read(): SavedProposal[] {
    try {
      const raw = localStorage.getItem(KEY);
      return raw ? (JSON.parse(raw) as SavedProposal[]) : [];
    } catch {
      return [];
    }
  }

  private write(all: SavedProposal[]) {
    localStorage.setItem(KEY, JSON.stringify(all));
  }

  async getAll(): Promise<SavedProposal[]> {
    return this.read().sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  }

  async getById(id: string): Promise<SavedProposal | null> {
    return this.read().find((p) => p.id === id) ?? null;
  }

  async create(proposal: SavedProposal): Promise<void> {
    const all = this.read();
    all.push(proposal);
    this.write(all);
  }

  async update(proposal: SavedProposal): Promise<void> {
    const all = this.read();
    const idx = all.findIndex((p) => p.id === proposal.id);
    if (idx === -1) {
      all.push(proposal);
    } else {
      all[idx] = proposal;
    }
    this.write(all);
  }

  async delete(id: string): Promise<void> {
    this.write(this.read().filter((p) => p.id !== id));
  }
}

export const proposalRepository: ProposalRepository = new LocalStorageProposalRepository();
