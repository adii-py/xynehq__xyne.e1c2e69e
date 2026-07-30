process.env.ENCRYPTION_KEY ??= "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=";
process.env.SERVICE_ACCOUNT_ENCRYPTION_KEY ??= "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=";
import { describe, it, expect } from "bun:test";

describe("utils/encryption.ts::Encryption", () => {
  it("Encryption throw case 0", async () => {
    const mod = await import("@/utils/encryption");
    await expect(async () => { await new mod.Encryption("O", "O", "O", "O", "O", "1", "O", "a", "O", "O", "O", "O", "O", "O", "O", "O", "O", "O", "O", "O", "O", "O", "O", "O", "O", "1", "8", "O", "O", "O", "O", "O"); }).toThrow();
  });
});
