import { describe, it, expect, beforeEach } from "vitest";
import { proposalRepository } from "../proposalStorage";
import type { SavedProposal } from "../../types/models";

function makeProposal(overrides: Partial<SavedProposal> = {}): SavedProposal {
  const now = new Date().toISOString();
  return {
    id: crypto.randomUUID(),
    title: "Test Proposal",
    status: "draft",
    createdAt: now,
    updatedAt: now,
    originalBrief: "A brief",
    mode: "detailed",
    currentVersionId: "v1",
    versions: [
      { id: "v1", label: "Original generation", createdAt: now, output: { mode: "detailed", sections: [], markdown: "" } },
    ],
    ...overrides,
  };
}

beforeEach(() => {
  localStorage.clear();
});

describe("proposalRepository", () => {
  it("returns an empty list when nothing is saved", async () => {
    expect(await proposalRepository.getAll()).toEqual([]);
  });

  it("creates and retrieves a proposal by id", async () => {
    const p = makeProposal();
    await proposalRepository.create(p);
    const found = await proposalRepository.getById(p.id);
    expect(found?.title).toBe("Test Proposal");
  });

  it("returns null for a missing id", async () => {
    expect(await proposalRepository.getById("nope")).toBeNull();
  });

  it("updates an existing proposal in place rather than duplicating it", async () => {
    const p = makeProposal();
    await proposalRepository.create(p);
    await proposalRepository.update({ ...p, title: "Renamed" });
    const all = await proposalRepository.getAll();
    expect(all).toHaveLength(1);
    expect(all[0].title).toBe("Renamed");
  });

  it("deletes a proposal", async () => {
    const p = makeProposal();
    await proposalRepository.create(p);
    await proposalRepository.delete(p.id);
    expect(await proposalRepository.getById(p.id)).toBeNull();
  });

  it("sorts getAll by most-recently-updated first", async () => {
    const older = makeProposal({ id: "a", updatedAt: "2024-01-01T00:00:00.000Z" });
    const newer = makeProposal({ id: "b", updatedAt: "2024-06-01T00:00:00.000Z" });
    await proposalRepository.create(older);
    await proposalRepository.create(newer);
    const all = await proposalRepository.getAll();
    expect(all.map((p) => p.id)).toEqual(["b", "a"]);
  });

  it("survives malformed localStorage content instead of throwing", async () => {
    localStorage.setItem("proposalspark.proposals.v1", "{not valid json");
    expect(await proposalRepository.getAll()).toEqual([]);
  });
});
