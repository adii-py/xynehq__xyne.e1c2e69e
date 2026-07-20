process.env.ENCRYPTION_KEY ??= "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=";
process.env.SERVICE_ACCOUNT_ENCRYPTION_KEY ??= "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=";
import { describe, it, expect } from "bun:test";

describe("api/chat/utils.ts::mimeTypeMap", () => {
  it("mimeTypeMap case 0", async () => {
    const mod = await import("@/api/chat/utils");
    const result = mod.mimeTypeMap;
    expect(result).toBeDefined();
    expect(result).toHaveProperty(".gif");
    expect(result).toHaveProperty(".jpeg");
    expect(result).toHaveProperty(".jpg");
    expect(result).toHaveProperty(".png");
    expect(result).toHaveProperty(".webp");
    expect(result).toBeDefined(); expect(typeof result).toBe('object');
  });
});
