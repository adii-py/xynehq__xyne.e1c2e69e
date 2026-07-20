process.env.ENCRYPTION_KEY ??= "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=";
process.env.SERVICE_ACCOUNT_ENCRYPTION_KEY ??= "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=";
import { describe, it, expect } from "bun:test";

describe("ai/modelConfig.ts::MODEL_CONFIGURATIONS", () => {
  it("MODEL_CONFIGURATIONS case 0", async () => {
    const mod = await import("@/ai/modelConfig");
    const result = mod.MODEL_CONFIGURATIONS;
    expect(result).toBeDefined();
    expect(result).toHaveProperty("aws-claude-3-5-haiku");
    expect(result).toHaveProperty("aws-claude-3-5-sonnet");
    expect(result).toHaveProperty("aws-claude-3-5-sonnet-v2");
    expect(result).toHaveProperty("aws-claude-3-7-sonnet");
    expect(result).toHaveProperty("aws-claude-opus-4");
    expect(result).toBeDefined(); expect(typeof result).toBe('object');
  });
});
