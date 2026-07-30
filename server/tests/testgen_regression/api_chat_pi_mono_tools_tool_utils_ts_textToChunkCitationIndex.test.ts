process.env.ENCRYPTION_KEY ??= "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=";
process.env.SERVICE_ACCOUNT_ENCRYPTION_KEY ??= "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=";
import { describe, it, expect } from "bun:test";

describe("api/chat/pi-mono/tools/tool-utils.ts::textToChunkCitationIndex", () => {
  it("textToChunkCitationIndex case 0", async () => {
    const mod = await import("@/api/chat/pi-mono/tools/tool-utils");
    const result = mod.textToChunkCitationIndex;
    expect(result).toBeDefined(); expect(typeof result).toBe('object');
  });
});
