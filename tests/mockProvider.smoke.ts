import { AIService } from "./src/ai/AIService";
import { MockProvider } from "./src/ai/mockProvider";

async function main() {
  const svc = new AIService(new MockProvider());
  const brief =
    "Hi, I run a small skincare brand and need help with my Shopify store. Checkout conversion is low on mobile and I'd like it connected to Klaviyo for abandoned cart emails. Looking to get this done in the next 3 weeks. Budget is flexible for the right person.";

  console.log("--- analyzeBrief ---");
  const analysis = await svc.analyzeBrief(brief, { yourName: "Alex" });
  console.log(JSON.stringify(analysis, null, 2).slice(0, 600));

  console.log("\n--- generateProposal ---");
  const { data: proposal, warnings } = await svc.generateProposal(analysis, { yourName: "Alex" }, "detailed");
  console.log(
    "sections:",
    proposal.sections.map((s) => s.title)
  );
  console.log("warnings:", warnings);

  console.log("\n--- refineProposal (make_more_persuasive) ---");
  const { data: refined } = await svc.refineProposal(proposal, "make_more_persuasive", { yourName: "Alex" });
  console.log("opening section after refine:\n", refined.sections[0].content);

  console.log("\n--- insufficient input guard ---");
  try {
    await svc.analyzeBrief("too short");
  } catch (e: any) {
    console.log("correctly threw:", e.name, "-", e.message);
  }

  console.log("\nALL SMOKE CHECKS PASSED");
}

main().catch((e) => {
  console.error("SMOKE TEST FAILED:", e);
  process.exit(1);
});
