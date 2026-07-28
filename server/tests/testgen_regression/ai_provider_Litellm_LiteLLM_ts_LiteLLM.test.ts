process.env.ENCRYPTION_KEY ??= "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=";
process.env.SERVICE_ACCOUNT_ENCRYPTION_KEY ??= "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=";
import { describe, it, expect } from "bun:test";

describe("suite_2ce93d", () => {
  it("f2p_bc89f0", async () => {
    const mod = await import("@/ai/provider/Litellm/LiteLLM");
    await expect(async () => { await new mod.LiteLLM("O", "O", "O", "O", "O", "O", "O", "O", "O", "O", "O"); }).toThrow();
  });
});
