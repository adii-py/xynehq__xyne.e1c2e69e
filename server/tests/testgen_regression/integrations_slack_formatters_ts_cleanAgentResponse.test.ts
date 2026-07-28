process.env.ENCRYPTION_KEY ??= "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=";
process.env.SERVICE_ACCOUNT_ENCRYPTION_KEY ??= "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=";
import { describe, it, expect } from "bun:test";

describe("integrations/slack/formatters.ts::cleanAgentResponse", () => {
  it("cleanAgentResponse case 0", async () => {
    const mod = await import("@/integrations/slack/formatters");
    const result = mod.cleanAgentResponse("O");
    expect(result).toEqual("O");
  });
});
