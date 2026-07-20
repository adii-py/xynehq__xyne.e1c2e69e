function drizzleTxnMock() {
  return {
    insert: () => ({
      values: () => ({
        returning: async () => [{ id: "record-1" }],
      }),
    }),
  };
}
process.env.ENCRYPTION_KEY ??= "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=";
process.env.SERVICE_ACCOUNT_ENCRYPTION_KEY ??= "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=";
process.env.KEYCLOAK_ISSUER_URL ??= "https://mock-keycloak.local/realms/xyne";
process.env.KEYCLOAK_CLIENT_ID ??= 'xyne-client';
globalThis.fetch = async (input: RequestInfo | URL, _init?: RequestInit) => ({ ok: true, status: 200, json: async () => ({ access_token: 'mock-token' }), text: async () => '', headers: new Headers() });
import { describe, it, expect } from "bun:test";

describe("db/summaries.ts::getAggregateSummary", () => {
  it("getAggregateSummary throw case 0", async () => {
    const mod = await import("@/db/summaries");
    await expect(async () => { await mod.getAggregateSummary("OTHER", {}); }).toThrow();
  });
});
