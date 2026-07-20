process.env.ENCRYPTION_KEY ??= "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=";
process.env.SERVICE_ACCOUNT_ENCRYPTION_KEY ??= "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=";
import { describe, it, expect } from "bun:test";

describe("api/chat/utils.ts::formatChainBreaksForPrompt", () => {
  it("formatChainBreaksForPrompt throw case 0", async () => {
    const mod = await import("@/api/chat/utils");
    await expect(async () => { await mod.formatChainBreaksForPrompt("O"); }).toThrow();
  });
});
