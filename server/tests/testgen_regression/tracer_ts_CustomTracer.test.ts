process.env.ENCRYPTION_KEY ??= "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=";
process.env.SERVICE_ACCOUNT_ENCRYPTION_KEY ??= "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=";
import { describe, it, expect } from "bun:test";

describe("tracer.ts::CustomTracer", () => {
  it("CustomTracer case 0", async () => {
    const mod = await import("@/tracer");
    const result = new mod.CustomTracer("O", "O", "O", "O", "O", "a", "a", "O", "O", "O", "O", "O", "O", "O", "O", "O", "O", "O", "O", "O", "O", "O", "O", "O", "O", "a", "O", "O", "O", "O", "O", "O", "O", "O", "O", "O", "O", "O", "D", "O", "O", "O", "O", "O");
    expect(result).toBeDefined();
    expect(result).toHaveProperty("langfuseInstance");
    expect(result).toHaveProperty("langfuseSpanMap");
    expect(result).toHaveProperty("langfuseTrace");
    expect(result).toHaveProperty("spans");
    expect(result).toHaveProperty("traceId");
    expect(result).toBeDefined(); expect(typeof result).toBe('object');
  });
});
