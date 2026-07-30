process.env.ENCRYPTION_KEY ??= "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=";
process.env.SERVICE_ACCOUNT_ENCRYPTION_KEY ??= "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=";
import { describe, it, expect } from "bun:test";

describe("lib/chunkPdfWithGemini.ts::parseGeminiChunkBlocks", () => {
  it("f2p_e9f5c1", async () => {
    const mod = await import("@/lib/chunkPdfWithGemini");
    const result = mod.parseGeminiChunkBlocks("O");
    expect(result).toBeDefined();
  });
});
