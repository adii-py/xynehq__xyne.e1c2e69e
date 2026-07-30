process.env.ENCRYPTION_KEY ??= "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=";
process.env.SERVICE_ACCOUNT_ENCRYPTION_KEY ??= "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=";
import { describe, it, expect } from "bun:test";

describe("db/user.ts::createUser", () => {
  it("createUser case 0", async () => {
    const mod = await import("@/db/user");
    const result = mod.createUser0, 0, "", "", "", "", "", "", "");
    expect(result).toBeDefined(); expect(typeof result).toBe('object');
  });
});
