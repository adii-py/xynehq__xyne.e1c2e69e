process.env.ENCRYPTION_KEY ??= "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=";
process.env.SERVICE_ACCOUNT_ENCRYPTION_KEY ??= "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=";
import { describe, it, expect } from "bun:test";

describe("suite_1300a8", () => {
  it("f2p_2315b5", async () => {
    const mod = await import("@/api/agentDocuments");
    const result = mod.listAgentDocumentsSchema;
    expect(result).toBeDefined();
  });
});
