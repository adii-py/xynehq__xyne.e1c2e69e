function drizzleTxnMock() {
  const baseRow = {
    id: "00000000-0000-4000-8000-000000000001",
    workflowExecutionId: "00000000-0000-4000-8000-000000000002",
    workflowStepTemplateId: "00000000-0000-4000-8000-000000000003",
    name: "step-1",
    type: "manual",
    status: "draft",
    parentStepId: null,
    prevStepIds: [],
    nextStepIds: [],
    toolExecIds: [],
    timeEstimate: 0,
    metadata: {},
    completedBy: null,
    createdAt: new Date(),
    updatedAt: new Date(),
    completedAt: null,
  };
  return {
    insert: () => ({
      values: (vals) => ({
        returning: async () => {
          const rows = Array.isArray(vals) ? vals : [vals];
          return rows.map((row, i) => ({
            ...baseRow,
            ...row,
            id: `00000000-0000-4000-8000-${String(i + 1).padStart(12, "0")}`,
            createdAt: new Date(),
            updatedAt: new Date(),
            completedAt: null,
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

describe("api/chat/utils.ts::extractNamesFromIntent", () => {
  it("extractNamesFromIntent case 0", async () => {
    const mod = await import("@/api/chat/utils");
    const result = mod.extractNamesFromIntent({"id": 1, "name": "test"});
    expect(result).toEqual({});
  });
});
