import type { ProposalStatus, SavedProposal } from '../types';

const STORAGE_KEY = 'proposalspark.library.v2';

/**
 * ProposalRepository — the only thing the UI talks to for persistence.
 * Backed by localStorage today; the interface is the seam a real backend
 * (Postgres/Supabase/etc.) would slot into later without UI changes.
 */
export interface ProposalRepository {
  list(): SavedProposal[];
  get(id: string): SavedProposal | undefined;
  save(proposal: SavedProposal): void;
  remove(id: string): void;
  rename(id: string, title: string): void;
  duplicate(id: string): SavedProposal | undefined;
  setStatus(id: string, status: ProposalStatus): void;
}

function readAll(): SavedProposal[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeAll(items: SavedProposal[]): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
}

export const localProposalRepository: ProposalRepository = {
  list() {
    return readAll().sort((a, b) => (a.updatedAt < b.updatedAt ? 1 : -1));
  },

  get(id) {
    return readAll().find((p) => p.id === id);
  },

  save(proposal) {
    const items = readAll();
    const idx = items.findIndex((p) => p.id === proposal.id);
    if (idx >= 0) {
      items[idx] = proposal;
    } else {
      items.push(proposal);
    }
    writeAll(items);
  },

  remove(id) {
    writeAll(readAll().filter((p) => p.id !== id));
  },

  rename(id, title) {
    const items = readAll();
    const idx = items.findIndex((p) => p.id === id);
    if (idx >= 0) {
      items[idx] = { ...items[idx], title, updatedAt: new Date().toISOString() };
      writeAll(items);
    }
  },

  duplicate(id) {
    const items = readAll();
    const source = items.find((p) => p.id === id);
    if (!source) return undefined;
    const copy: SavedProposal = {
      ...source,
      id: crypto.randomUUID(),
      title: `${source.title} (copy)`,
      status: 'Draft',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    items.push(copy);
    writeAll(items);
    return copy;
  },

  setStatus(id, status) {
    const items = readAll();
    const idx = items.findIndex((p) => p.id === id);
    if (idx >= 0) {
      items[idx] = { ...items[idx], status, updatedAt: new Date().toISOString() };
      writeAll(items);
    }
  },
};
