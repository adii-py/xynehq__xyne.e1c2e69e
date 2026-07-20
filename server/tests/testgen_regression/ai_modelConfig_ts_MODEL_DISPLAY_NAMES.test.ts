process.env.ENCRYPTION_KEY ??= "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=";
process.env.SERVICE_ACCOUNT_ENCRYPTION_KEY ??= "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=";
import { describe, it, expect } from "bun:test";

describe("ai/modelConfig.ts::MODEL_DISPLAY_NAMES", () => {
  it("MODEL_DISPLAY_NAMES case 0", async () => {
    const mod = await import("@/ai/modelConfig");
    const result = mod.MODEL_DISPLAY_NAMES;
    expect(result).toBeDefined();
    expect(result).toHaveProperty("amazon.nova-lite-v1:0");
    expect(result).toHaveProperty("amazon.nova-micro-v1:0");
    expect(result).toHaveProperty("amazon.nova-pro-v1:0");
    expect(result).toHaveProperty("anthropic.claude-3-5-haiku-20241022-v1:0");
    expect(result).toHaveProperty("anthropic.claude-3-5-sonnet-20240620-v1:0");
    expect(result).toBeDefined(); expect(typeof result).toBe('object');
  });
});
