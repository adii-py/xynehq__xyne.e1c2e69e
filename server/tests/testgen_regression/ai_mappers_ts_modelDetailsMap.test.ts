process.env.ENCRYPTION_KEY ??= "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=";
process.env.SERVICE_ACCOUNT_ENCRYPTION_KEY ??= "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=";
import { describe, it, expect } from "bun:test";

describe("suite_262274", () => {
  it("f2p_15e2e9", async () => {
    const mod = await import("@/ai/mappers");
    const result = mod.modelDetailsMap;
    expect(result).toBeDefined();
    expect(result).toHaveProperty("aws-claude-3-5-haiku");
    expect(result).toHaveProperty("aws-claude-3-5-sonnet");
    expect(result).toHaveProperty("aws-claude-3-5-sonnet-v2");
    expect(result).toHaveProperty("aws-claude-3-7-sonnet");
    expect(result).toHaveProperty("aws-claude-opus-4");
    expect(result).toBeDefined(); expect(typeof result).toBe('object');
  });
});
