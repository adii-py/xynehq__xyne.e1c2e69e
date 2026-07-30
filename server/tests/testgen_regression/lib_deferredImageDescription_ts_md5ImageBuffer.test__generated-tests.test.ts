process.env.ENCRYPTION_KEY ??= "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=";
process.env.SERVICE_ACCOUNT_ENCRYPTION_KEY ??= "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=";
import { describe, it, expect } from "bun:test";

describe("lib/deferredImageDescription.ts::md5ImageBuffer", () => {
  it("md5ImageBuffer case 0", async () => {
    const mod = await import("@/lib/deferredImageDescription");
    const result = mod.md5ImageBuffer([]);
    expect(result).toEqual("d41d8cd98f00b204e9800998ecf8427e");
  });
});
