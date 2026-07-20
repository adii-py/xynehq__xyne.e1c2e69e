import { describe, it, expect, mock } from "bun:test"
import { installTestgenHarnessMocks } from "./_testgenHarnessMocks"
installTestgenHarnessMocks()

describe("integrations/tracker.ts::Tracker.setTotalUsers", () => {
  it("Tracker_setTotalUsers side-effect 0", async () => {
    const mod = await import("@/integrations/tracker");
    const inst = new mod.Tracker(["Gmail", "service_account"]);
    inst.setTotalUsers("0");
    const observed = inst.getServiceAccountProgress();
    expect(observed).toBeDefined();
  });
});
