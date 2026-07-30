process.env.ENCRYPTION_KEY ??= "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=";
process.env.SERVICE_ACCOUNT_ENCRYPTION_KEY ??= "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=";
import { describe, it, expect } from "bun:test";

describe("api/chat/agent-registry.ts::formatInternalAgentsForPrompt", () => {
  it("formatInternalAgentsForPrompt case 0", async () => {
    const mod = await import("@/api/chat/agent-registry");
    const result = mod.formatInternalAgentsForPrompt("O", "O", "a", "a", "a", "a", "O", "O", "O", "O", "O", "O", "O", "O", "O", "O", "O", "a", "O", "O", "O", "O", "O", "O", "O");
    expect(String(result)).toContain("JSON");
    expect(typeof result).toBe('string');
    expect(String(result).length).toBeGreaterThan(91);
  });
});
