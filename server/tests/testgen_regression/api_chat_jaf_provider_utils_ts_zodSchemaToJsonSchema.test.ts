process.env.ENCRYPTION_KEY ??= "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=";
process.env.SERVICE_ACCOUNT_ENCRYPTION_KEY ??= "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=";
import { describe, it, expect } from "bun:test";

describe("api/chat/jaf-provider-utils.ts::zodSchemaToJsonSchema", () => {
  it("zodSchemaToJsonSchema case 0", async () => {
    const mod = await import("@/api/chat/jaf-provider-utils");
    const result = mod.zodSchemaToJsonSchema("O");
    expect(result).toBeDefined();
    expect(result).toHaveProperty("type");
    expect(result).toBeDefined(); expect(typeof result).toBe('object');
  });
});
