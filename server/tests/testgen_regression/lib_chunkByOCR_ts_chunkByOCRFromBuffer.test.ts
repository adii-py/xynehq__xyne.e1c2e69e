
function drizzleTxnMock() {
  return {
    insert: () => ({
      values: (vals) => ({
        returning: async () => {
          const rows = Array.isArray(vals) ? vals : [vals];
          return rows.map((row, i) => ({
            ...row,
            id: row.id ?? `00000000-0000-4000-8000-${String(i + 1).padStart(12, "0")}`,
            createdAt: row.createdAt ?? new Date(),
            updatedAt: row.updatedAt ?? new Date(),
          }));
        },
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

describe("suite_3ce4b3", () => {
  it("f2p_bd19c1", async () => {
    const mod = await import("@/lib/chunkByOCR");
    await expect(async () => { await mod.chunkByOCRFromBuffer({"id": 1, "name": "test", "length": {}, "slice": {}, "_large": [0, 1, 2, 3, 4, 5, "[+44]"]}, "xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx", "xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx"); }).toThrow();
  });
});
