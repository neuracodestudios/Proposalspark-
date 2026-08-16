import { describe, it, expect, vi } from "vitest";
import { z } from "zod";
import { runStructuredPrompt, type ModelProvider } from "../client";
import {
  SchemaValidationError,
  RetryBudgetExceededError,
} from "../errors";
import type { PromptContract } from "../prompts";

const schema = z.object({ ok: z.boolean(), name: z.string() });

function makePrompt(overrides: Partial<PromptContract> = {}): PromptContract {
  return {
    version: "test@1.0.0",
    system: "sys",
    user: "usr",
    expectsJson: true,
    ...overrides,
  };
}

describe("runStructuredPrompt", () => {
  it("returns validated data on a clean first response", async () => {
    const provider: ModelProvider = {
      complete: vi.fn().mockResolvedValue(JSON.stringify({ ok: true, name: "Alex" })),
    };
    const result = await runStructuredPrompt(schema, { provider, prompt: makePrompt() });
    expect(result).toEqual({ ok: true, name: "Alex" });
    expect(provider.complete).toHaveBeenCalledTimes(1);
  });

  it("strips markdown code fences before parsing", async () => {
    const provider: ModelProvider = {
      complete: vi.fn().mockResolvedValue('```json\n{"ok": true, "name": "Alex"}\n```'),
    };
    const result = await runStructuredPrompt(schema, { provider, prompt: makePrompt() });
    expect(result).toEqual({ ok: true, name: "Alex" });
  });

  it("strips leading/trailing prose around the JSON object", async () => {
    const provider: ModelProvider = {
      complete: vi.fn().mockResolvedValue('Here is the JSON:\n{"ok": true, "name": "Alex"}\nHope that helps!'),
    };
    const result = await runStructuredPrompt(schema, { provider, prompt: makePrompt() });
    expect(result).toEqual({ ok: true, name: "Alex" });
  });

  it("repairs a trailing comma", async () => {
    const provider: ModelProvider = {
      complete: vi.fn().mockResolvedValue('{"ok": true, "name": "Alex",}'),
    };
    const result = await runStructuredPrompt(schema, { provider, prompt: makePrompt() });
    expect(result).toEqual({ ok: true, name: "Alex" });
  });

  it("retries on transport failure and succeeds on a later attempt", async () => {
    const provider: ModelProvider = {
      complete: vi
        .fn()
        .mockRejectedValueOnce(new Error("network blip"))
        .mockResolvedValueOnce(JSON.stringify({ ok: true, name: "Alex" })),
    };
    const onRetry = vi.fn();
    const result = await runStructuredPrompt(schema, { provider, prompt: makePrompt(), onRetry });
    expect(result).toEqual({ ok: true, name: "Alex" });
    expect(onRetry).toHaveBeenCalledTimes(1);
    expect(provider.complete).toHaveBeenCalledTimes(2);
  });

  it("gives up after the retry budget with RetryBudgetExceededError", async () => {
    const provider: ModelProvider = {
      complete: vi.fn().mockRejectedValue(new Error("always fails")),
    };
    await expect(runStructuredPrompt(schema, { provider, prompt: makePrompt() })).rejects.toBeInstanceOf(
      RetryBudgetExceededError
    );
    expect(provider.complete).toHaveBeenCalledTimes(3);
  });

  it("throws SchemaValidationError immediately without retrying on a shape mismatch", async () => {
    const provider: ModelProvider = {
      complete: vi.fn().mockResolvedValue(JSON.stringify({ ok: true })), // missing `name`
    };
    await expect(runStructuredPrompt(schema, { provider, prompt: makePrompt() })).rejects.toBeInstanceOf(
      SchemaValidationError
    );
    // Schema errors are a prompt bug, not flakiness — must not burn the retry budget.
    expect(provider.complete).toHaveBeenCalledTimes(1);
  });

  it("treats an empty response as unparsable and retries", async () => {
    const provider: ModelProvider = {
      complete: vi.fn().mockResolvedValue(""),
    };
    await expect(runStructuredPrompt(schema, { provider, prompt: makePrompt() })).rejects.toThrow();
    expect(provider.complete).toHaveBeenCalledTimes(3);
  });

  it("passes raw text through untouched when expectsJson is false", async () => {
    const rawSchema = z.string();
    const provider: ModelProvider = {
      complete: vi.fn().mockResolvedValue("plain text response"),
    };
    const result = await runStructuredPrompt(rawSchema, {
      provider,
      prompt: makePrompt({ expectsJson: false }),
    });
    expect(result).toBe("plain text response");
  });
});
