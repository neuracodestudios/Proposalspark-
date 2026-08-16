import { beforeEach, describe, expect, it } from 'vitest';
import { localProposalRepository } from './repository';
import type { SavedProposal } from '../types';

function makeRecord(overrides: Partial<SavedProposal> = {}): SavedProposal {
  const now = new Date().toISOString();
  return {
    id: crypto.randomUUID(),
    title: 'Test Proposal',
    client: 'Acme Co',
    createdAt: now,
    updatedAt: now,
    status: 'Draft',
    briefText: 'A brief that is definitely long enough to pass validation checks.',
    context: { yourName: 'Alex' },
    analysis: {
      clientGoal: 'goal',
      problem: 'problem',
      requirements: [],
      deliverables: [],
      timeline: '',
      budget: '',
      constraints: [],
      risks: [],
      missingInformation: [],
      recommendedScope: [],
      pricing: { competitive: '$1', recommended: '$2', premium: '$3', reasoning: 'r' },
      proposalStrategy: 'strategy',
    },
    proposal: {
      mode: 'detailed',
      sections: [{ id: 's1', type: 'opening', title: 'Opening', content: 'Hello' }],
      markdown: '## Opening\n\nHello',
    },
    mode: 'detailed',
    ...overrides,
  };
}

describe('localProposalRepository', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('save then list returns the saved record', () => {
    const record = makeRecord();
    localProposalRepository.save(record);
    const items = localProposalRepository.list();
    expect(items).toHaveLength(1);
    expect(items[0].id).toBe(record.id);
  });

  it('get retrieves by id', () => {
    const record = makeRecord();
    localProposalRepository.save(record);
    expect(localProposalRepository.get(record.id)?.title).toBe('Test Proposal');
  });

  it('rename updates the title', () => {
    const record = makeRecord();
    localProposalRepository.save(record);
    localProposalRepository.rename(record.id, 'Renamed');
    expect(localProposalRepository.get(record.id)?.title).toBe('Renamed');
  });

  it('duplicate creates a new record with a new id', () => {
    const record = makeRecord();
    localProposalRepository.save(record);
    const copy = localProposalRepository.duplicate(record.id);
    expect(copy).toBeDefined();
    expect(copy!.id).not.toBe(record.id);
    expect(localProposalRepository.list()).toHaveLength(2);
  });

  it('setStatus updates status', () => {
    const record = makeRecord();
    localProposalRepository.save(record);
    localProposalRepository.setStatus(record.id, 'Sent');
    expect(localProposalRepository.get(record.id)?.status).toBe('Sent');
  });

  it('remove deletes the record', () => {
    const record = makeRecord();
    localProposalRepository.save(record);
    localProposalRepository.remove(record.id);
    expect(localProposalRepository.get(record.id)).toBeUndefined();
  });
});
