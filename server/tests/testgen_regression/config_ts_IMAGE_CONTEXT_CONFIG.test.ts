process.env.ENCRYPTION_KEY ??= "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=";
process.env.SERVICE_ACCOUNT_ENCRYPTION_KEY ??= "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=";
import { describe, it, expect } from "bun:test";

describe("config.ts::IMAGE_CONTEXT_CONFIG", () => {
  it("IMAGE_CONTEXT_CONFIG case 0", async () => {
    const mod = await import("@/config");
    const result = mod.IMAGE_CONTEXT_CONFIG;
    expect(result).toBeDefined();
    expect(result).toHaveProperty("alwaysIncludeAttachments");
    expect(result).toHaveProperty("enabled");
    expect(result).toHaveProperty("maxImagesPerCall");
    expect(result).toHaveProperty("maxImagesPerFile");
    expect(result).toHaveProperty("recencyWindow");
    expect(result).toBeDefined(); expect(typeof result).toBe('object');
  });
});
