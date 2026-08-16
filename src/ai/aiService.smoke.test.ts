import { describe, expect, it } from 'vitest';
import { AIService } from './core/AIService';
import { InsufficientInputError } from './core/errors';
import { MockProvider } from './mockProvider';

const BRIEF =
  "Hi, I run a small skincare brand and need help with my Shopify store. Checkout conversion is low on mobile and I'd like it connected to Klaviyo for abandoned cart emails. Looking to get this done in the next 3 weeks. Budget is flexible for the right person.";

describe('AIService + MockProvider (full pipeline, no API key required)', () => {
  const svc = new AIService(new MockProvider());

  it('analyzeBrief extracts real facts from the brief without inventing anything', async () => {
    const analysis = await svc.analyzeBrief(BRIEF, { yourName: 'Alex' });
    expect(analysis.requirements.join(' ')).toMatch(/Shopify/i);
    expect(analysis.requirements.join(' ')).toMatch(/Klaviyo/i);
    expect(analysis.timeline).toMatch(/3\s?weeks/i);
    // budget is described as flexible, not a fabricated number
    expect(analysis.budget.toLowerCase()).toContain('flexible');
  });

  it('generateProposal produces brief-specific sections with no fabricated credentials', async () => {
    const analysis = await svc.analyzeBrief(BRIEF, { yourName: 'Alex' });
    const { data: proposal, warnings } = await svc.generateProposal(analysis, { yourName: 'Alex' }, 'detailed');

    expect(proposal.sections.length).toBeGreaterThan(0);
    expect(proposal.markdown).toMatch(/Shopify/i);
    expect(proposal.markdown).toMatch(/Klaviyo/i);

    // Anti-hallucination: no fabricated experience/results should appear,
    // since no yourExpertise/credentials were supplied in context.
    expect(warnings.length).toBe(0);
    expect(proposal.markdown).not.toMatch(/\d{2,}\+?\s+(clients|companies|brands)/i);
    expect(proposal.markdown).not.toMatch(/award[- ]winning/i);
  });

  it('generateProposal reflects user-supplied expertise into the approach section', async () => {
    const analysis = await svc.analyzeBrief(BRIEF, { yourName: 'Alex', yourExpertise: '5 years building Shopify storefronts' });
    const { data: proposal } = await svc.generateProposal(
      analysis,
      { yourName: 'Alex', yourExpertise: '5 years building Shopify storefronts' },
      'detailed'
    );
    expect(proposal.markdown).toMatch(/5 years building Shopify storefronts/i);
  });

  it('refineProposal (make_more_persuasive) meaningfully rewrites content, not just appends', async () => {
    const analysis = await svc.analyzeBrief(BRIEF, { yourName: 'Alex' });
    const { data: proposal } = await svc.generateProposal(analysis, { yourName: 'Alex' }, 'detailed');
    const original = proposal.sections[0].content;

    const { data: refined } = await svc.refineProposal(proposal, 'make_more_persuasive', { yourName: 'Alex' });

    expect(refined.sections[0].content).not.toBe(original);
    expect(refined.sections.length).toBe(proposal.sections.length);
  });

  it('rejects an insufficient brief before any model call', async () => {
    await expect(svc.analyzeBrief('too short')).rejects.toBeInstanceOf(InsufficientInputError);
  });

  it('supports a custom refinement instruction', async () => {
    const analysis = await svc.analyzeBrief(BRIEF, { yourName: 'Alex' });
    const { data: proposal } = await svc.generateProposal(analysis, { yourName: 'Alex' }, 'detailed');
    const { data: refined } = await svc.refineProposal(
      proposal,
      'custom',
      { yourName: 'Alex' },
      'Make this sound more confident without becoming aggressive.'
    );
    expect(refined.markdown.length).toBeGreaterThan(0);
  });
});
