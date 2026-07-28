process.env.ENCRYPTION_KEY ??= "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=";
process.env.SERVICE_ACCOUNT_ENCRYPTION_KEY ??= "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=";
import { describe, it, expect } from "bun:test";

describe("suite_e406d1", () => {
  it("f2p_1460a2", async () => {
    const mod = await import("@/api/agentDocuments");
    const result = mod.getAgentDocumentSchema;
    expect(result).toBeDefined();
  });
});
