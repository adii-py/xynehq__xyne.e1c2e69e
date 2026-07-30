process.env.ENCRYPTION_KEY ??= "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=";
process.env.SERVICE_ACCOUNT_ENCRYPTION_KEY ??= "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=";
import { describe, it, expect } from "bun:test";

describe("suite_73f9f1", () => {
  it("f2p_561888", async () => {
    const mod = await import("@/ai/prompts");
    const result = mod.AnalyzeUserQuerySystemPrompt;
    expect(String(result)).toContain("JSON");
    expect(typeof result).toBe('string');
    expect(String(result).length).toBeGreaterThan(125);
  });
});
