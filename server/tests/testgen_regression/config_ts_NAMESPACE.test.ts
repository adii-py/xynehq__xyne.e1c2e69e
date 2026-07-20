process.env.ENCRYPTION_KEY ??= "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=";
process.env.SERVICE_ACCOUNT_ENCRYPTION_KEY ??= "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=";
import { describe, it, expect } from "bun:test";

describe("config.ts::NAMESPACE", () => {
  it("NAMESPACE case 0", async () => {
    const mod = await import("@/config");
    const result = mod.NAMESPACE;
    expect(typeof result).toBe('string');
    expect(String(result).length).toBeGreaterThan(10);
  });
});
