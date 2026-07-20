process.env.ENCRYPTION_KEY ??= "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=";
process.env.SERVICE_ACCOUNT_ENCRYPTION_KEY ??= "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=";
import { describe, it, expect } from "bun:test";

describe("api/chat/utils.ts::textToChunkCitationIndex", () => {
  it("textToChunkCitationIndex case 0", async () => {
    const mod = await import("@/api/chat/utils");
    const result = mod.textToChunkCitationIndex;
    expect(result).toBeDefined(); expect(typeof result).toBe('object');
  });
});
