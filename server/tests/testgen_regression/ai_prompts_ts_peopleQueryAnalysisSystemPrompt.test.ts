process.env.ENCRYPTION_KEY ??= "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=";
process.env.SERVICE_ACCOUNT_ENCRYPTION_KEY ??= "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=";
import { describe, it, expect } from "bun:test";

describe("ai/prompts.ts::peopleQueryAnalysisSystemPrompt", () => {
  it("peopleQueryAnalysisSystemPrompt case 0", async () => {
    const mod = await import("@/ai/prompts");
    const result = mod.peopleQueryAnalysisSystemPrompt;
    expect(String(result)).toContain("category");
    expect(typeof result).toBe('string');
    expect(String(result).length).toBeGreaterThan(125);
  });
});
