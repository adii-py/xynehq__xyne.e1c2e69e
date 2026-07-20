import { describe, it, expect, mock } from "bun:test"
import { installTestgenHarnessMocks } from "./_testgenHarnessMocks"
installTestgenHarnessMocks()

describe("integrations/tracker.ts::Tracker.setCurrent", () => {
  it("Tracker_setCurrent side-effect 0", async () => {
    const mod = await import("@/integrations/tracker");
    const inst = new mod.Tracker(["Gmail", "service_account"]);
    inst.setCurrent("OTHER");
    const observed = inst.getOAuthProgress();
    expect(observed).toBeDefined();
  });
});
