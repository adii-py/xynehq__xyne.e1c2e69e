process.env.ENCRYPTION_KEY ??= "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=";
process.env.SERVICE_ACCOUNT_ENCRYPTION_KEY ??= "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=";
import { describe, it, expect } from "bun:test";

describe("api/chat/pi-mono/fragment-utils.ts::getFragmentDedupKey", () => {
  it("getFragmentDedupKey case 0", async () => {
    const mod = await import("@/api/chat/pi-mono/fragment-utils");
    const result = mod.getFragmentDedupKey("O");
    expect(result).toBeDefined();
  });
});
