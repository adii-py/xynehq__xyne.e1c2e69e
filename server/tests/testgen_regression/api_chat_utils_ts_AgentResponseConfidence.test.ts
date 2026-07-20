process.env.ENCRYPTION_KEY ??= "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=";
process.env.SERVICE_ACCOUNT_ENCRYPTION_KEY ??= "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=";
import { describe, it, expect } from "bun:test";

describe("api/chat/utils.ts::AgentResponseConfidence", () => {
  it("AgentResponseConfidence case 0", async () => {
    const mod = await import("@/api/chat/utils");
    const result = mod.AgentResponseConfidence;
    expect(result).toEqual(0.85);
    expect(typeof result).toBe('number');
  });
});
