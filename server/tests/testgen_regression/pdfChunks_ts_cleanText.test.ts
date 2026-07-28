process.env.ENCRYPTION_KEY ??= "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=";
process.env.SERVICE_ACCOUNT_ENCRYPTION_KEY ??= "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=";
import { describe, it, expect } from "bun:test";

describe("pdfChunks.ts::cleanText", () => {
  it("cleanText case 0", async () => {
    const mod = await import("@/pdfChunks");
    const result = mod.cleanText("O");
    expect(result).toEqual("O");
  });
});
