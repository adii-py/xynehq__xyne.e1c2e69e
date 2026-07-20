process.env.ENCRYPTION_KEY ??= "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=";
process.env.SERVICE_ACCOUNT_ENCRYPTION_KEY ??= "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=";
import { describe, it, expect } from "bun:test";

describe("ai/provider/summary.ts::generateWholeResolutionSummary", () => {
  it("generateWholeResolutionSummary throw case 0", async () => {
    const mod = await import("@/ai/provider/summary");
    await expect(async () => { await mod.generateWholeResolutionSummary("O", "O", "O", "O", "O", "O", "O", "O", "O", "O", "O", "O", "a", "O", "O", "a", "O", "O", "O", "O", "O", "a", "O", "O", "O", "O", "!", "!", "O", "O", "1", "O", "a", "O", "O", "O", "O", "O", "O", "a", "O", "O", "O", "O", "O", "O", "O", "O", "O", "0", "O", "O", "a", "O", "O", "a", "a", "a", "a", "a", "a", "a", "a", "a", "a", "a", "a", "a", "a", "a", "a", "O", "O", "O", "O", "O"); }).toThrow();
  });
});
