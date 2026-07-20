process.env.ENCRYPTION_KEY ??= "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=";
process.env.SERVICE_ACCOUNT_ENCRYPTION_KEY ??= "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=";
import { describe, it, expect } from "bun:test";

describe("ai/agentPrompts.ts::agentPeopleQueryAnalysisSystemPrompt", () => {
  it("agentPeopleQueryAnalysisSystemPrompt case 0", async () => {
    const mod = await import("@/ai/agentPrompts");
    const result = mod.agentPeopleQueryAnalysisSystemPrompt;
    expect(String(result)).toContain("category");
    expect(typeof result).toBe('string');
    expect(String(result).length).toBeGreaterThan(125);
  });
});
