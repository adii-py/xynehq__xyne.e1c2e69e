process.env.ENCRYPTION_KEY ??= "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=";
process.env.SERVICE_ACCOUNT_ENCRYPTION_KEY ??= "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=";
import { describe, it, expect } from "bun:test";

describe("suite_7931e5", () => {
  it("f2p_abf362", async () => {
    const mod = await import("@/api/chat/utils");
    const result = mod.AgentResponseConfidence;
    expect(result).toEqual(0.85);
    expect(typeof result).toBe('number');
  });
});
