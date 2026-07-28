import { describe, it, expect, mock } from "bun:test"
import { installTestgenHarnessMocks } from "./_testgenHarnessMocks"
installTestgenHarnessMocks()

describe("suite_3c5e53", () => {
  it("f2p_7ec3ac", async () => {
    const mod = await import("@/integrations/database/config");
    const result = mod.getDefaultDatabaseConfig([]);
    expect(result).toMatchObject({"port": 1433, "batchSize": 1000});
    expect(result.port).toBe(1433);
  });
});
