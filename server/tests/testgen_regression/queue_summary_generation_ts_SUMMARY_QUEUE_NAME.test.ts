process.env.ENCRYPTION_KEY ??= "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=";
process.env.SERVICE_ACCOUNT_ENCRYPTION_KEY ??= "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=";
import { describe, it, expect } from "bun:test";

describe("queue/summary-generation.ts::SUMMARY_QUEUE_NAME", () => {
  it("SUMMARY_QUEUE_NAME case 0", async () => {
    const mod = await import("@/queue/summary-generation");
    const result = mod.SUMMARY_QUEUE_NAME;
    expect(typeof result).toBe('string');
    expect(String(result).length).toBeGreaterThan(10);
  });
});
