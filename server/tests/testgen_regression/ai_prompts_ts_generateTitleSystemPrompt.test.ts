process.env.ENCRYPTION_KEY ??= "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=";
process.env.SERVICE_ACCOUNT_ENCRYPTION_KEY ??= "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=";
import { describe, it, expect } from "bun:test";

describe("ai/prompts.ts::generateTitleSystemPrompt", () => {
  it("generateTitleSystemPrompt case 0", async () => {
    const mod = await import("@/ai/prompts");
    const result = mod.generateTitleSystemPrompt;
    expect(String(result)).toContain("title");
    expect(typeof result).toBe('string');
    expect(String(result).length).toBeGreaterThan(75);
  });
});
