process.env.ENCRYPTION_KEY ??= "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=";
process.env.SERVICE_ACCOUNT_ENCRYPTION_KEY ??= "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=";
import { describe, it, expect } from "bun:test";

describe("ai/agentPrompts.ts::agentGenerateTitleSystemPrompt", () => {
  it("agentGenerateTitleSystemPrompt case 0", async () => {
    const mod = await import("@/ai/agentPrompts");
    const result = mod.agentGenerateTitleSystemPrompt;
    expect(String(result)).toContain("title");
    expect(typeof result).toBe('string');
    expect(String(result).length).toBeGreaterThan(69);
  });
});
