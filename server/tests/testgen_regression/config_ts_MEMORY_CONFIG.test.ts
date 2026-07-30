process.env.ENCRYPTION_KEY ??= "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=";
process.env.SERVICE_ACCOUNT_ENCRYPTION_KEY ??= "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=";
import { describe, it, expect } from "bun:test";

describe("config.ts::MEMORY_CONFIG", () => {
  it("MEMORY_CONFIG case 0", async () => {
    const mod = await import("@/config");
    const result = mod.MEMORY_CONFIG;
    expect(result).toBeDefined();
    expect(result).toHaveProperty("MAX_CHAT_MEMORY_CHUNKS");
    expect(result).toHaveProperty("MAX_EPISODIC_MEMORIES");
    expect(result).toHaveProperty("WORKING_MEMORY_MESSAGES");
    expect(result).toBeDefined(); expect(typeof result).toBe('object');
  });
});
