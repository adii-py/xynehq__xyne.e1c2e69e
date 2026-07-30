process.env.ENCRYPTION_KEY ??= "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=";
process.env.SERVICE_ACCOUNT_ENCRYPTION_KEY ??= "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=";
import { describe, it, expect } from "bun:test";

describe("ai/provider/base.ts::regex", () => {
  it("regex case 0", async () => {
    const mod = await import("@/ai/provider/base");
    const result = mod.regex;
    expect(result).toBeDefined(); expect(typeof result).toBe('object');
  });
});
