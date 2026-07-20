process.env.ENCRYPTION_KEY ??= "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=";
process.env.SERVICE_ACCOUNT_ENCRYPTION_KEY ??= "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=";
import { describe, it, expect } from "bun:test";

describe("lib/chunkPdfWithGemini.ts::parseGeminiChunkBlocks", () => {
  it("parseGeminiChunkBlocks case 0", async () => {
    const mod = await import("@/lib/chunkPdfWithGemini");
    const result = mod.parseGeminiChunkBlocks("O");
    expect(Array.isArray(result)).toBe(true);
  });
});
