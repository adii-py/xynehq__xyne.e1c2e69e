import { describe, it, expect, mock } from "bun:test"
import { installTestgenHarnessMocks } from "./_testgenHarnessMocks"
installTestgenHarnessMocks()

describe("integrations/tracker.ts::Tracker.setOAuthUser", () => {
  it("Tracker_setOAuthUser side-effect 0", async () => {
    const mod = await import("@/integrations/tracker");
    const inst = new mod.Tracker(["Gmail", "service_account"]);
    inst.setOAuthUser("OTHER");
    const observed = inst.getOAuthProgress();
    expect(observed).toBeDefined();
  });
});
