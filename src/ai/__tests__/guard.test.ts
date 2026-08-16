import { describe, it, expect } from "vitest";
import { assembleSystemPrompt, scanForFabrication, ANTI_HALLUCINATION_RULE } from "../guard";
import type { ProposalContext } from "../schemas";

describe("assembleSystemPrompt", () => {
  it("always prepends the anti-hallucination rule to task instructions", () => {
    const result = assembleSystemPrompt("Do the specific task.");
    expect(result.startsWith(ANTI_HALLUCINATION_RULE)).toBe(true);
    expect(result).toContain("Do the specific task.");
  });
});

describe("scanForFabrication", () => {
  const emptyContext: ProposalContext = {};

  it("flags an unverified performance statistic", () => {
    const warnings = scanForFabrication(
      "I've helped clients see a 300% increase in conversion.",
      emptyContext
    );
    expect(warnings.some((w) => w.pattern === "unverified performance statistic")).toBe(true);
  });

  it("flags an unverified client count claim", () => {
    const warnings = scanForFabrication("I've worked with 50+ clients in this space.", emptyContext);
    expect(warnings.some((w) => w.pattern === "unverified client count")).toBe(true);
  });

  it("flags an unverified award/certification claim", () => {
    const warnings = scanForFabrication("As an award-winning designer, I bring...", emptyContext);
    expect(warnings.some((w) => w.pattern === "unverified award/certification claim")).toBe(true);
  });

  it("does not flag plain process/approach language", () => {
    const warnings = scanForFabrication(
      "My approach would focus on identifying the highest-impact bottlenecks first.",
      emptyContext
    );
    expect(warnings).toHaveLength(0);
  });

  it("does not flag a claim that traces back to user-supplied expertise", () => {
    const context: ProposalContext = { yourExpertise: "helped 50+ clients with Shopify migrations" };
    const warnings = scanForFabrication("I've helped 50+ clients with Shopify migrations.", context);
    expect(warnings).toHaveLength(0);
  });

  it("returns multiple warnings when several fabrication patterns appear", () => {
    const warnings = scanForFabrication(
      "Award-winning agency that helped 100+ clients achieve a 250% increase in revenue.",
      emptyContext
    );
    expect(warnings.length).toBeGreaterThanOrEqual(2);
  });
});
