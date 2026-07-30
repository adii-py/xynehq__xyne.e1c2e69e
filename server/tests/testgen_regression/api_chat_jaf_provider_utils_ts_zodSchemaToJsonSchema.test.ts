process.env.ENCRYPTION_KEY ??= "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=";
process.env.SERVICE_ACCOUNT_ENCRYPTION_KEY ??= "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=";
import { describe, it, expect } from "bun:test";

describe("suite_f22a57", () => {
  it("f2p_dc0572", async () => {
    const mod = await import("@/api/chat/jaf-provider-utils");
    const result = mod.zodSchemaToJsonSchema("O");
    expect(result).toBeDefined();
    expect(result).toHaveProperty("type");
    expect(result).toBeDefined(); expect(typeof result).toBe('object');
  });
});
