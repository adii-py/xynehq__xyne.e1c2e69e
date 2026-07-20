process.env.ENCRYPTION_KEY ??= "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=";
process.env.SERVICE_ACCOUNT_ENCRYPTION_KEY ??= "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=";
import { describe, it, expect } from "bun:test";

describe("api/chat/utils.ts::textToImageCitationIndex", () => {
  it("textToImageCitationIndex case 0", async () => {
    const mod = await import("@/api/chat/utils");
    const result = mod.textToImageCitationIndex;
    expect(result).toBeDefined(); expect(typeof result).toBe('object');
  });
});
