import type { ModelProvider } from './core/client';

/**
 * MockProvider — a ModelProvider implementation that never calls a real AI.
 * It parses the prompt's `user` text (built by src/ai/core/prompts.ts) well
 * enough to tell which of the four operations is being requested, then
 * returns schema-valid JSON derived from the actual brief/proposal content.
 *
 * Hard rule mirrored from guard.ts: this mock never invents credentials,
 * client counts, results, or testimonials. It only ever reflects back
 * what was actually supplied in the brief or context.
 */
export class MockProvider implements ModelProvider {
  async complete({ system, user }: { system: string; user: string }): Promise<string> {
    await delay(500);

    if (user.startsWith('CLIENT BRIEF:')) {
      return JSON.stringify(mockAnalyzeBrief(user));
    }
    if (user.startsWith('CURRENT PROPOSAL:')) {
      return JSON.stringify(mockRefineProposal(system, user));
    }
    if (system.includes('Recommend three pricing figures')) {
      return JSON.stringify(mockPricing(user));
    }
    if (user.startsWith('BRIEF ANALYSIS:')) {
      return JSON.stringify(mockGenerateProposal(system, user));
    }

    throw new Error('MockProvider: unrecognized prompt shape.');
  }
}

function delay(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/* ---------------------------------------------------------------------- */
/* Shared parsing helpers                                                  */
/* ---------------------------------------------------------------------- */

function extractSection(text: string, label: string): string {
  const match = text.match(new RegExp(`${label}:\\s*"""\\s*([\\s\\S]*?)\\s*"""`));
  return match ? match[1].trim() : '';
}

/**
 * Returns the raw "USER-SUPPLIED CONTEXT:" block so callers can look up
 * values by label prefix. Some labels (e.g. the expertise line) contain
 * parentheses/punctuation, so this deliberately avoids a strict key regex
 * and instead matches on a known prefix per lookup — see contextValue().
 */
function contextBlock(text: string): string {
  return text.split('USER-SUPPLIED CONTEXT:')[1] ?? '';
}

function contextValue(text: string, labelPrefix: string): string | undefined {
  const block = contextBlock(text);
  for (const line of block.split('\n')) {
    if (line.startsWith(labelPrefix)) {
      const idx = line.indexOf(':');
      if (idx >= 0) return line.slice(idx + 1).trim();
    }
  }
  return undefined;
}

const KNOWN_TECH = [
  'Shopify', 'Klaviyo', 'WordPress', 'Webflow', 'Stripe', 'Mailchimp',
  'HubSpot', 'Salesforce', 'React', 'Next.js', 'iOS', 'Android', 'Figma',
  'SEO', 'Google Ads', 'Meta Ads', 'TikTok', 'Notion', 'Airtable', 'API',
];

function detectMentioned(brief: string, list: string[]): string[] {
  return list.filter((term) => new RegExp(`\\b${escapeRe(term)}\\b`, 'i').test(brief));
}

function escapeRe(s: string) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function detectTimeline(brief: string): string {
  const m = brief.match(/\b(\d+\s?-\s?\d+|\d+)\s?(day|days|week|weeks|month|months)\b/i);
  return m ? m[0] : '';
}

function detectBudget(brief: string): string {
  const dollar = brief.match(/\$[\d,]+(\.\d+)?/);
  if (dollar) return dollar[0];
  if (/flexible/i.test(brief) && /budget/i.test(brief)) return 'Flexible / not specified';
  if (/budget/i.test(brief)) return 'Mentioned but not quantified';
  return '';
}

function splitSentences(text: string): string[] {
  return text
    .replace(/\s+/g, ' ')
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);
}

/* ---------------------------------------------------------------------- */
/* analyzeBrief                                                            */
/* ---------------------------------------------------------------------- */

function mockAnalyzeBrief(user: string) {
  const brief = extractSection(user, 'CLIENT BRIEF');
  const sentences = splitSentences(brief);
  const tech = detectMentioned(brief, KNOWN_TECH);
  const timeline = detectTimeline(brief);
  const budget = detectBudget(brief);

  const problemSentence =
    sentences.find((s) => /\b(low|issue|problem|struggl|drop|slow|difficult|can'?t|need help)\b/i.test(s)) ??
    sentences[0] ?? brief;

  const requirements = tech.length
    ? tech.map((t) => `Work involving ${t}`)
    : sentences.slice(1, 3);

  const deliverables = tech.length
    ? [`Updated ${tech[0]} implementation`, ...(tech[1] ? [`${tech[1]} integration/configuration`] : [])]
    : ['Deliverables not explicitly listed in the brief'];

  const missingInformation: string[] = [];
  if (!budget) missingInformation.push('Budget not specified');
  if (!timeline) missingInformation.push('Timeline not specified');
  if (!/revision/i.test(brief)) missingInformation.push('Revision limits not specified');

  const risks: string[] = [];
  if (timeline && !budget) risks.push('Timeline is defined but budget is open-ended — scope could expand without a cost ceiling.');
  if (tech.length > 1) risks.push(`Multiple systems involved (${tech.join(', ')}) — integration dependencies are not detailed.`);
  if (!risks.length) risks.push('No major scope ambiguity detected from the brief alone.');

  const baseEstimate = 800 + tech.length * 400 + (timeline ? 200 : 0);

  return {
    clientGoal: sentences[0] ?? brief.slice(0, 140),
    problem: problemSentence,
    requirements: requirements.length ? requirements : ['Not explicitly stated in the brief'],
    deliverables,
    timeline: timeline || '',
    budget: budget || '',
    constraints: timeline ? [`Delivery expected within ${timeline}`] : [],
    risks,
    missingInformation,
    recommendedScope: deliverables,
    pricing: {
      competitive: `$${baseEstimate}`,
      recommended: `$${Math.round(baseEstimate * 1.35)}`,
      premium: `$${Math.round(baseEstimate * 1.8)}`,
      reasoning: `Estimated from scope size (${tech.length || 'unspecified'} system${tech.length === 1 ? '' : 's'} involved)${timeline ? ` and a ${timeline} timeline` : ''}. This is a mock-provider estimate for development only — not a real market rate.`,
    },
    proposalStrategy: tech.length
      ? `Lead with a concrete plan addressing ${tech.join(' and ')} directly, since those are the specific systems named in the brief.`
      : 'Lead with clarifying questions where the brief is ambiguous, and keep the proposed approach general until scope is confirmed.',
  };
}

/* ---------------------------------------------------------------------- */
/* generateProposal                                                        */
/* ---------------------------------------------------------------------- */

function mockGenerateProposal(system: string, user: string) {
  const analysisJson = user.split('BRIEF ANALYSIS:\n')[1]?.split('\n\nUSER-SUPPLIED CONTEXT:')[0] ?? '{}';
  const analysis = safeParse(analysisJson);
  const modeMatch = system.match(/"mode":\s*"([a-z]+)"/);
  const mode = modeMatch ? modeMatch[1] : 'detailed';

  const name = contextValue(user, 'Freelancer name') || 'I';
  const expertise = contextValue(user, 'Freelancer expertise');

  const sections: { id: string; type: string; title: string; content: string }[] = [];

  sections.push({
    id: 's-opening',
    type: 'opening',
    title: 'Opening',
    content: `Thanks for sharing the details on this project. ${analysis.problem || analysis.clientGoal || 'Based on what you\'ve described'}, here is how I would approach it.`,
  });

  sections.push({
    id: 's-understanding',
    type: 'understanding',
    title: "Understanding of the Client's Need",
    content: `The core objective is: ${analysis.clientGoal || 'not fully specified in the brief'}. The main problem to solve is: ${analysis.problem || 'to be clarified'}.${analysis.requirements?.length ? ` This involves ${analysis.requirements.join(', ')}.` : ''}`,
  });

  sections.push({
    id: 's-approach',
    type: 'approach',
    title: 'Proposed Approach',
    content: expertise
      ? `Drawing on ${expertise}, I would ${(analysis.proposalStrategy || 'work through this systematically, starting with the highest-impact area first.').toLowerCase()}`
      : (analysis.proposalStrategy || 'I would work through this systematically, starting with the highest-impact area first, then iterating based on what the data shows.'),
  });

  if (analysis.deliverables?.length) {
    sections.push({
      id: 's-deliverables',
      type: 'deliverables',
      title: 'Scope / Deliverables',
      content: analysis.deliverables.map((d: string) => `• ${d}`).join('\n'),
    });
  }

  if (analysis.timeline) {
    sections.push({
      id: 's-timeline',
      type: 'timeline',
      title: 'Timeline',
      content: `Targeting delivery within ${analysis.timeline}, based on the timeframe mentioned in your brief.`,
    });
  }

  sections.push({
    id: 's-investment',
    type: 'investment',
    title: 'Investment',
    content: analysis.pricing
      ? `Estimated range: ${analysis.pricing.competitive} – ${analysis.pricing.premium}, with ${analysis.pricing.recommended} as the recommended scope. ${analysis.pricing.reasoning}`
      : 'Pricing to be confirmed once scope is finalized.',
  });

  if (analysis.missingInformation?.length) {
    sections.push({
      id: 's-assumptions',
      type: 'custom',
      title: 'Assumptions / Scope Notes',
      content: `A few things I'd confirm before starting: ${analysis.missingInformation.join('; ')}.`,
    });
  }

  sections.push({
    id: 's-next',
    type: 'nextStep',
    title: 'Next Steps',
    content: `If this direction sounds right, let's set up a short call to confirm scope and get started.${name !== 'I' ? `\n\n— ${name}` : ''}`,
  });

  const markdown = sections.map((s) => `## ${s.title}\n\n${s.content}`).join('\n\n');

  return { mode, sections, markdown };
}

/* ---------------------------------------------------------------------- */
/* refineProposal                                                          */
/* ---------------------------------------------------------------------- */

function mockRefineProposal(system: string, user: string) {
  const proposalJson = user.split('CURRENT PROPOSAL:\n')[1]?.split('\n\nUSER-SUPPLIED CONTEXT:')[0] ?? '{}';
  const proposal = safeParse(proposalJson);
  const sections = (proposal.sections ?? []).map((s: any) => ({ ...s }));

  const instructionMatch = system.match(/Apply this instruction: "([^"]*)"/);
  const instruction = instructionMatch ? instructionMatch[1] : '';

  const rewrite = (text: string): string => {
    if (/sharpen the value proposition/i.test(instruction)) {
      return `${text}\n\nThe outcome this delivers is directly tied to the goal you described — not just task completion.`;
    }
    if (/cut every section/i.test(instruction)) {
      return splitSentences(text)[0] ?? text;
    }
    if (/senior-consultant tone/i.test(instruction) || /register/i.test(instruction)) {
      return text.replace(/\bI would\b/g, 'I recommend we').replace(/\bI'd\b/g, "I'd advise we");
    }
    if (/natural, direct speech/i.test(instruction)) {
      return text.replace(/\bI recommend we\b/g, "Let's").replace(/\bI would\b/g, "I'd");
    }
    if (/business outcome/i.test(instruction)) {
      return `${text} The focus throughout is the business result, not just the deliverable itself.`;
    }
    if (/rewrite only the opening/i.test(instruction)) {
      return text;
    }
    if (/low-friction call to action/i.test(instruction)) {
      return `Happy to hop on a quick 15-minute call this week to align on scope — no pressure either way, just want to make sure this is the right fit before moving forward.`;
    }
    if (/milestone/i.test(instruction)) {
      return `${text}\n\nMilestones:\n1. Kickoff and scope confirmation\n2. Core implementation\n3. Review and handoff`;
    }
    if (/frames price against the value/i.test(instruction)) {
      return `${text} This is framed against the outcome delivered, not just hours spent.`;
    }
    if (/generic-sounding phrasing/i.test(instruction)) {
      return text
        .replace(/I am thrilled to submit my proposal/gi, "Here's my proposal")
        .replace(/in today's competitive digital landscape/gi, 'given where things stand right now');
    }
    // custom instruction fallback
    return `${text}\n\n(Revised per: "${instruction}")`;
  };

  const applyToAll = !/rewrite only/i.test(instruction);

  const nextSections = sections.map((s: any) => {
    if (!applyToAll && s.type !== 'opening' && s.type !== 'nextStep') return s;
    return { ...s, content: rewrite(s.content) };
  });

  const markdown = nextSections.map((s: any) => `## ${s.title}\n\n${s.content}`).join('\n\n');

  return { mode: proposal.mode ?? 'detailed', sections: nextSections, markdown };
}

/* ---------------------------------------------------------------------- */
/* pricing                                                                  */
/* ---------------------------------------------------------------------- */

function mockPricing(user: string) {
  const analysisJson = user.split('BRIEF ANALYSIS:\n')[1]?.split('\n\nUSER-SUPPLIED CONTEXT:')[0] ?? '{}';
  const analysis = safeParse(analysisJson);
  return analysis.pricing ?? {
    competitive: '$800',
    recommended: '$1,100',
    premium: '$1,600',
    reasoning: 'Estimated range for development/testing purposes (mock provider).',
  };
}

function safeParse(text: string): any {
  try {
    return JSON.parse(text);
  } catch {
    return {};
  }
}
