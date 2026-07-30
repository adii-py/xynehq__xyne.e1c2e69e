process.env.ENCRYPTION_KEY ??= "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=";
process.env.SERVICE_ACCOUNT_ENCRYPTION_KEY ??= "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=";
import { describe, it, expect } from "bun:test";

describe("utils/image.ts::THUMBNAIL_QUALITY", () => {
  it("THUMBNAIL_QUALITY case 0", async () => {
    const mod = await import("@/utils/image");
    const result = mod.THUMBNAIL_QUALITY;
    expect(result).toEqual(80);
    expect(typeof result).toBe('number');
  });
});
