process.env.ENCRYPTION_KEY ??= "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=";
process.env.SERVICE_ACCOUNT_ENCRYPTION_KEY ??= "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=";
import { describe, it, expect } from "bun:test";

describe("db/user.ts::createUserApiKey", () => {
  it("createUserApiKey case 0", async () => {
    const mod = await import("@/db/user");
    const result = await mod.createUserApiKey("O", "O", "O", "O", "O", "O", "O", "O", "O", "O", "O", "O", "O", "O", "a", "D", "O", "O", "O", "O", "O", "O", "O", "O", "O", "O", "O", "O", "O");
    expect(result).toBeDefined();
    expect(result).toBeDefined(); expect(typeof result).toBe('object');
  });
});
