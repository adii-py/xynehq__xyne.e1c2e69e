process.env.ENCRYPTION_KEY ??= "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=";
process.env.SERVICE_ACCOUNT_ENCRYPTION_KEY ??= "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=";
import { describe, it, expect } from "bun:test";

describe("ai/agentPrompts.ts::agentMetadataAnalysisSystemPrompt", () => {
  it("agentMetadataAnalysisSystemPrompt case 0", async () => {
    const mod = await import("@/ai/agentPrompts");
    const result = mod.agentMetadataAnalysisSystemPrompt;
    expect(String(result)).toContain("Your");
    expect(typeof result).toBe('string');
    expect(String(result).length).toBeGreaterThan(125);
  });
});
