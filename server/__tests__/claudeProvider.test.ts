import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { ClaudeProvider } from "../claudeProvider";
import { ModelUnavailableError } from "../../src/ai/errors";

const originalFetch = global.fetch;

afterEach(() => {
  global.fetch = originalFetch;
  vi.restoreAllMocks();
});

describe("ClaudeProvider construction", () => {
  it("throws immediately when no API key is available", () => {
    expect(() => new ClaudeProvider(undefined)).toThrow(/ANTHROPIC_API_KEY/);
  });

  it("accepts an explicitly passed key", () => {
    expect(() => new ClaudeProvider("test-key")).not.toThrow();
  });
});

describe("ClaudeProvider.complete", () => {
  it("extracts text from a well-formed Anthropic response", async () => {
    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ content: [{ type: "text", text: '{"ok": true}' }] }),
    }) as unknown as typeof fetch;

    const provider = new ClaudeProvider("test-key");
    const result = await provider.complete({ system: "sys", user: "usr" });
    expect(result).toBe('{"ok": true}');
  });

  it("sends the API key in the x-api-key header, never in the body or a bearer token", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ content: [{ type: "text", text: "ok" }] }),
    });
    global.fetch = fetchMock as unknown as typeof fetch;

    const provider = new ClaudeProvider("super-secret-key");
    await provider.complete({ system: "sys", user: "usr" });

    const [, options] = fetchMock.mock.calls[0];
    expect(options.headers["x-api-key"]).toBe("super-secret-key");
    expect(options.body).not.toContain("super-secret-key");
  });

  it("throws ModelUnavailableError on a non-2xx response instead of leaking raw body to the caller unhandled", async () => {
    global.fetch = vi.fn().mockResolvedValue({
      ok: false,
      status: 401,
      text: async () => "unauthorized",
    }) as unknown as typeof fetch;

    const provider = new ClaudeProvider("bad-key");
    await expect(provider.complete({ system: "sys", user: "usr" })).rejects.toBeInstanceOf(
      ModelUnavailableError
    );
  });

  it("throws ModelUnavailableError on a network failure", async () => {
    global.fetch = vi.fn().mockRejectedValue(new TypeError("fetch failed")) as unknown as typeof fetch;

    const provider = new ClaudeProvider("test-key");
    await expect(provider.complete({ system: "sys", user: "usr" })).rejects.toBeInstanceOf(
      ModelUnavailableError
    );
  });

  it("throws ModelUnavailableError when the response has no text content block", async () => {
    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ content: [{ type: "tool_use" }] }),
    }) as unknown as typeof fetch;

    const provider = new ClaudeProvider("test-key");
    await expect(provider.complete({ system: "sys", user: "usr" })).rejects.toBeInstanceOf(
      ModelUnavailableError
    );
  });
});
