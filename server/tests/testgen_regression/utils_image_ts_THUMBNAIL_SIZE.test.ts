process.env.ENCRYPTION_KEY ??= "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=";
process.env.SERVICE_ACCOUNT_ENCRYPTION_KEY ??= "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=";
import { describe, it, expect } from "bun:test";

describe("utils/image.ts::THUMBNAIL_SIZE", () => {
  it("THUMBNAIL_SIZE case 0", async () => {
    const mod = await import("@/utils/image");
    const result = mod.THUMBNAIL_SIZE;
    expect(result).toEqual(200);
    expect(typeof result).toBe('number');
  });
});
