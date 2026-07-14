process.env.ENCRYPTION_KEY ??= "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=";
process.env.SERVICE_ACCOUNT_ENCRYPTION_KEY ??= "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=";
import { describe, it, expect } from "bun:test";

describe("ai/prompts.ts::promptGenerationSystemPrompt", () => {
  it("promptGenerationSystemPrompt case 0", async () => {
    const mod = await import("@/ai/prompts");
    const result = mod.promptGenerationSystemPrompt;
    expect(String(result)).toContain("I'll help you");
    expect(typeof result).toBe('string');
    expect(String(result).length).toBeGreaterThan(125);
  });
});
