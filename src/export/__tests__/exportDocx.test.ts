import { describe, it, expect } from "vitest";
import { buildProposalDocx } from "../exportDocx";

describe("buildProposalDocx", () => {
  it("produces a non-empty .docx blob with the correct mime type", async () => {
    const blob = await buildProposalDocx({
      title: "Mobile Checkout Proposal",
      clientName: "Acme Skincare",
      providerName: "Alex",
      sections: [
        { id: "opening", type: "opening", title: "Understanding Your Project", content: "Line one.\nLine two." },
        { id: "investment", type: "investment", title: "Investment", content: "Recommended: $2,400" },
      ],
    });
    expect(blob.size).toBeGreaterThan(0);
    expect(blob.type).toContain("wordprocessingml");
  });

  it("handles an empty sections array without throwing", async () => {
    const blob = await buildProposalDocx({ title: "Empty Proposal", sections: [] });
    expect(blob.size).toBeGreaterThan(0);
  });
});
