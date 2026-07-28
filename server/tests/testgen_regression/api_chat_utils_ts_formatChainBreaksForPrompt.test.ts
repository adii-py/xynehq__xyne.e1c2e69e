process.env.ENCRYPTION_KEY ??= "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=";
process.env.SERVICE_ACCOUNT_ENCRYPTION_KEY ??= "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=";
import { describe, it, expect } from "bun:test";

describe("suite_d9cee6", () => {
  it("f2p_c78eca", async () => {
    const mod = await import("@/api/chat/utils");
    await expect(async () => { await mod.formatChainBreaksForPrompt("O"); }).toThrow();
  });
});
