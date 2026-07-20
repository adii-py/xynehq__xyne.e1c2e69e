import { describe, it, expect, mock } from "bun:test"
import { installTestgenHarnessMocks } from "./_testgenHarnessMocks"
installTestgenHarnessMocks()

describe("utils/apple-auth.ts::validateAppleToken", () => {
  it("validateAppleToken throw case 0", async () => {
    const mod = await import("@/utils/apple-auth");
    await expect(async () => { await mod.validateAppleToken("OTHER", "a"); }).toThrow();
  });
});
