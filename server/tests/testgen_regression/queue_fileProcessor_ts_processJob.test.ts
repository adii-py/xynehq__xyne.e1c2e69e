process.env.ENCRYPTION_KEY ??= "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=";
process.env.SERVICE_ACCOUNT_ENCRYPTION_KEY ??= "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=";
import { describe, it, expect } from "bun:test";

describe("queue/fileProcessor.ts::processJob", () => {
  it("processJob throw case 0", async () => {
    const mod = await import("@/queue/fileProcessor");
    await expect(async () => { await mod.processJob("O", "O", "O", "O", "O", "O", "a", "O", "O", "O", "O", "O", "O", "O", "O", "a", "O", "O", "O", "O", "O", "O", "O", "O", "O", "O", "/", "O", "-", "O"); }).toThrow();
  });
});
