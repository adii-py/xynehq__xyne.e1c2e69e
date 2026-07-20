process.env.ENCRYPTION_KEY ??= "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=";
process.env.SERVICE_ACCOUNT_ENCRYPTION_KEY ??= "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=";
import { describe, it, expect } from "bun:test";

describe("queue/episodic-memory-extraction.ts::queueEpisodicMemoryExtraction", () => {
  it("queueEpisodicMemoryExtraction throw case 0", async () => {
    const mod = await import("@/queue/episodic-memory-extraction");
    await expect(async () => { await mod.queueEpisodicMemoryExtraction("O", "O", "O", "O", "O", "O", "O", "O", "O", "O", "2", "O", "O", "O", "O", "O", "O", "O", "O", "6", "2", "O", "O", "O"); }).toThrow();
  });
});
