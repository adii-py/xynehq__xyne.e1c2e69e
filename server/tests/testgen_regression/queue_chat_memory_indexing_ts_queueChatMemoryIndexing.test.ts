process.env.ENCRYPTION_KEY ??= "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=";
process.env.SERVICE_ACCOUNT_ENCRYPTION_KEY ??= "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=";
import { describe, it, expect } from "bun:test";

describe("queue/chat-memory-indexing.ts::queueChatMemoryIndexing", () => {
  it("queueChatMemoryIndexing throw case 0", async () => {
    const mod = await import("@/queue/chat-memory-indexing");
    await expect(async () => { await mod.queueChatMemoryIndexing("O", "O", "O", "O", "O", "O", "O", "O", "O", "O", "O", "O", "O", "2", "O", "O", "O", "O", "O", "O", "O", "6", "2", "O", "O", "O", "O", "O", "O"); }).toThrow();
  });
});
