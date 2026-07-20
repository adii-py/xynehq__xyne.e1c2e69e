process.env.ENCRYPTION_KEY ??= "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=";
process.env.SERVICE_ACCOUNT_ENCRYPTION_KEY ??= "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=";
import { describe, it, expect } from "bun:test";

describe("ai/prompts.ts::metadataAnalysisSystemPrompt", () => {
  it("metadataAnalysisSystemPrompt case 0", async () => {
    const mod = await import("@/ai/prompts");
    const result = mod.metadataAnalysisSystemPrompt;
    expect(String(result)).toContain("JSON");
    expect(typeof result).toBe('string');
    expect(String(result).length).toBeGreaterThan(125);
  });
});
