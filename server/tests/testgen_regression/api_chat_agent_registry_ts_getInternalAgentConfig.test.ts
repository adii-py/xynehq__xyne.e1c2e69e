process.env.ENCRYPTION_KEY ??= "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=";
process.env.SERVICE_ACCOUNT_ENCRYPTION_KEY ??= "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=";
import { describe, it, expect } from "bun:test";

describe("api/chat/agent-registry.ts::getInternalAgentConfig", () => {
  it("getInternalAgentConfig case 0", async () => {
    const mod = await import("@/api/chat/agent-registry");
    const result = mod.getInternalAgentConfig("O");
    expect(result).toEqual(null);
  });
});
