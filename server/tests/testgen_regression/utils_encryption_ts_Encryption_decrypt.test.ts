import { describe, it, expect, mock } from "bun:test"
import { installTestgenHarnessMocks } from "./_testgenHarnessMocks"
installTestgenHarnessMocks()

describe("utils/encryption.ts::Encryption.decrypt", () => {
  it("Encryption_decrypt throw case 0", async () => {
    const mod = await import("@/utils/encryption");
    await expect(async () => { await inst.decrypt("OTHER"); }).toThrow();
  });
});
