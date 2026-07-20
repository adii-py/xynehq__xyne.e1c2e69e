import { describe, it, expect, mock } from "bun:test"
import { installTestgenHarnessMocks } from "./_testgenHarnessMocks"
installTestgenHarnessMocks()

describe("integrations/ingestionState.ts::IngestionState.update", () => {
  it("IngestionState_update side-effect 0", async () => {
    const mod = await import("@/integrations/ingestionState");
    const inst = new mod.IngestionState({"connectorId": 1, "workspaceId": 1, "userId": 1, "db": drizzleTxnMock(), "initialState": {"lastUpdated": "2026-01-01T00:00:00.000Z"}});
    await inst.update({"id": 1, "name": "test"});
    const observed = inst.get();
    expect(observed).toMatchObject({"id": 1, "name": "test"});
  });
});
