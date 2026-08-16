/**
 * mockProvider.ts
 *
 * A deterministic, local `ModelProvider` implementation used so the app is
 * genuinely usable in environments without a configured `GEMINI_API_KEY`
 * (this sandbox has no network path to the Gemini API). It returns
 * schema-valid JSON built from the actual brief text — not lorem ipsum —
 * so the rest of the pipeline (validation, fabrication scanning, versioning,
 * export) is exercised for real, using the exact prompt text prompts.ts
 * produces.
 *
 * This is NOT a stand-in for AI quality. It exists so:
 *   1. The app works today without any external credentials.
 *   2. Swapping in a real provider (see server/geminiProvider.ts +
 *      apiProvider.ts) requires changing one line — see ai/index.ts.
 *
 * ProposalSpark must never claim "AI-generated" output came from a real
 * model when it didn't — see ai/index.ts's `AI_PROVIDER_NAME`, which the UI
 * surfaces so this is never silently passed off as Gemini output.
 */
import type { ModelProvider } from "./client";

function firstSentence(text: string): string {
  const clean = text.trim().replace(/\s+/g, " ");
  const match = clean.match(/^.{0,140}?[.!?](\s|$)/);
  return (match ? match[0] : clean.slice(0, 140)).trim();
}

function guessProjectType(brief: string): string {
  const b = brief.toLowerCase();
  const table: [string, string][] = [
    ["shopify", "E-commerce development"],
    ["wordpress", "Web development"],
    ["logo", "Branding & identity"],
    ["brand", "Branding & identity"],
    ["seo", "SEO"],
    ["video", "Video production"],
    ["photograph", "Photography"],
    ["landing page", "Web design"],
    ["website", "Web development"],
    ["app", "Product development"],
    ["automation", "Automation / workflow"],
    ["copy", "Copywriting"],
    ["content", "Content / copywriting"],
    ["marketing", "Marketing"],
    ["social media", "Social media management"],
  ];
  for (const [needle, label] of table) if (b.includes(needle)) return label;
  return "Professional services";
}

function extractBullets(brief: string, max: number): string[] {
  const lines = brief
    .split(/\n|(?<=[.!?])\s+/)
    .map((l) => l.trim())
    .filter((l) => l.length > 8 && l.length < 160);
  return Array.from(new Set(lines)).slice(0, max);
}

function mockAnalyze(user: string): any {
  const briefMatch = user.match(/CLIENT BRIEF:\s*"""([\s\S]*?)"""/);
  const brief = briefMatch ? briefMatch[1] : user;
  const projectType = guessProjectType(brief);
  const bullets = extractBullets(brief, 6);
  const hasBudget = /\$\s?\d|budget|usd|per hour|\/hr/i.test(brief);
  const hasTimeline = /week|month|deadline|asap|by \w+ \d/i.test(brief);

  return {
    clientGoal: `${projectType} that addresses: ${firstSentence(brief)}`,
    problem: firstSentence(brief),
    requirements: bullets.slice(0, 4).length
      ? bullets.slice(0, 4)
      : ["Requirements were not explicit in the brief — confirm scope before starting."],
    deliverables: bullets.slice(0, 3).length
      ? bullets.slice(0, 3)
      : ["Deliverables were not explicit — propose a scoped list for the client to confirm."],
    timeline: hasTimeline ? "Timeline referenced in brief — confirm exact dates with client." : "",
    budget: hasBudget ? "Budget referenced in brief — confirm exact figure with client." : "",
    constraints: [],
    risks: [
      !hasBudget ? "No budget stated — pricing below is an estimate, not a quote from the client." : "",
      !hasTimeline ? "No timeline stated — confirm before committing to dates." : "",
      "Brief was analyzed locally (mock provider) — treat this as a rough first pass, not a final read.",
    ].filter(Boolean),
    missingInformation: [
      !hasBudget ? "Client budget" : "",
      !hasTimeline ? "Desired timeline" : "",
      "Point of contact / decision maker",
    ].filter(Boolean),
    recommendedScope: bullets.slice(0, 3),
    pricing: {
      competitive: "$1,800",
      recommended: "$2,400",
      premium: "$3,200",
      reasoning:
        "Estimated from brief length and stated scope only — no market data was consulted. Adjust using your own rate and experience.",
    },
    proposalStrategy: `Open by showing you understood "${firstSentence(
      brief
    )}", then scope the ${projectType.toLowerCase()} work concretely before naming a price.`,
  };
}

function sectionsFromAnalysis(analysis: any, mode: string) {
  const all = [
    {
      id: "opening",
      type: "opening",
      title: "Understanding Your Project",
      content: `${analysis.clientGoal} Based on what you've shared, the core priority is: ${analysis.problem}`,
    },
    { id: "approach", type: "approach", title: "Proposed Approach", content: analysis.proposalStrategy },
    {
      id: "deliverables",
      type: "deliverables",
      title: "Scope & Deliverables",
      content:
        ((analysis.deliverables as string[]) || []).map((d) => `• ${d}`).join("\n") ||
        "Deliverables to be finalized with client.",
    },
    {
      id: "timeline",
      type: "timeline",
      title: "Timeline",
      content: analysis.timeline || "Timeline to be confirmed once scope is finalized together.",
    },
    {
      id: "investment",
      type: "investment",
      title: "Investment",
      content: `Recommended: ${analysis.pricing.recommended}\n\n${analysis.pricing.reasoning}`,
    },
    {
      id: "nextStep",
      type: "nextStep",
      title: "Next Step",
      content: "If this direction looks right, reply and I'll confirm scope details before we begin.",
    },
  ];
  const sections = mode === "short" || mode === "email" ? all.filter((s) => s.id !== "deliverables") : all;
  const markdown = sections.map((s) => `## ${s.title}\n\n${s.content}`).join("\n\n");
  return { mode, sections, markdown };
}

function mockGenerate(user: string, system: string): unknown {
  const analysisMatch = user.match(/BRIEF ANALYSIS:\s*([\s\S]*?)\n\nUSER-SUPPLIED CONTEXT:/);
  const modeMatch = system.match(/"mode":\s*"(\w+)"/);
  let analysis: any = {};
  try {
    analysis = analysisMatch ? JSON.parse(analysisMatch[1]) : {};
  } catch {
    analysis = {};
  }
  const mode = modeMatch?.[1] || "detailed";
  return sectionsFromAnalysis(analysis, mode);
}

function mockRefine(user: string, system: string): unknown {
  const proposalMatch = user.match(/CURRENT PROPOSAL:\s*([\s\S]*?)\n\nUSER-SUPPLIED CONTEXT:/);
  const instructionMatch = system.match(/Apply this\s+instruction:\s*"([\s\S]*?)"/);
  let existing: any;
  try {
    existing = proposalMatch ? JSON.parse(proposalMatch[1]) : null;
  } catch {
    existing = null;
  }
  if (!existing?.sections?.length) {
    return sectionsFromAnalysis(mockAnalyze(user), "detailed");
  }
  const note = instructionMatch?.[1] ? `(Revised: ${instructionMatch[1]})` : "(Revised per your instruction.)";
  const sections = existing.sections.map((s: any, i: number) =>
    i === 0 ? { ...s, content: `${s.content}\n\n${note}` } : s
  );
  const markdown = sections.map((s: any) => `## ${s.title}\n\n${s.content}`).join("\n\n");
  return { mode: existing.mode, sections, markdown };
}

function mockPricing(user: string): unknown {
  return mockAnalyze(`CLIENT BRIEF:\n"""${user}"""`).pricing;
}

/** Local, offline, deterministic ModelProvider — see file header. */
export class MockProvider implements ModelProvider {
  async complete({ system, user }: { system: string; user: string }): Promise<string> {
    // Simulate latency so loading states are real and visible, not instant.
    await new Promise((r) => setTimeout(r, 500 + Math.random() * 500));

    if (system.includes("analyzing a freelance client brief")) {
      return JSON.stringify(mockAnalyze(user));
    }
    if (system.includes("revising an existing freelance proposal")) {
      return JSON.stringify(mockRefine(user, system));
    }
    if (system.includes("Write a freelance proposal")) {
      return JSON.stringify(mockGenerate(user, system));
    }
    if (system.includes("Recommend three pricing figures")) {
      return JSON.stringify(mockPricing(user));
    }
    throw new Error("MockProvider: unrecognized prompt shape");
  }
}
