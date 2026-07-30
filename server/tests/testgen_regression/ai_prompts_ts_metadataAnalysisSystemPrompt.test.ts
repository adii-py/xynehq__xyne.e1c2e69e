process.env.ENCRYPTION_KEY ??= "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=";
process.env.SERVICE_ACCOUNT_ENCRYPTION_KEY ??= "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=";
import { describe, it, expect } from "bun:test";

describe("suite_963c21", () => {
  it("f2p_a99c20", async () => {
    const mod = await import("@/ai/prompts");
    const result = mod.metadataAnalysisSystemPrompt;
    expect(String(result)).toContain("JSON");
    expect(typeof result).toBe('string');
    expect(String(result).length).toBeGreaterThan(125);
  });
});
