import { describe, it, expect, mock } from "bun:test"
import { installTestgenHarnessMocks } from "./_testgenHarnessMocks"
installTestgenHarnessMocks()

describe("integrations/tracker.ts::Tracker.setTotal", () => {
  it("Tracker_setTotal side-effect 0", async () => {
    const mod = await import("@/integrations/tracker");
    const inst = new mod.Tracker(["Gmail", "service_account"]);
    inst.setTotal("0");
    const observed = inst.getOAuthProgress();
    expect(observed.total).toEqual("0");
  });
});
