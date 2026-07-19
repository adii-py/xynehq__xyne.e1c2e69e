
import { describe, expect, test } from "bun:test"
import { readFileSync } from "fs"
import { createSyntheticDocFromChatMemory, createDocumentState } from "@/api/chat/document-memory"
describe("independent bug evidence", () => {
  test("memory synthetic doc id uses sequence counter", () => {
    const doc = createSyntheticDocFromChatMemory("chat-1", { chatId: "chat-1", turnNumber: 3 })
    expect(doc.docId).toMatch(/seq:3:/)
  })
  test("memory synthetic doc id honors toolCallId", () => {
    const doc = createSyntheticDocFromChatMemory("chat-1", { chatId: "chat-1", turnNumber: 3, toolCallId: "tc-9" } as any)
    expect(doc.docId).toContain("tc-9")
  })
})
describe("unaffected business invariants", () => {
  test("memory createDocumentState stable", () => {
    const doc = createDocumentState("p2p-doc", { docId: "p2p-doc", title: "p2p" } as any)
    expect(doc.source?.title).toBe("p2p")
  })
  test("memory createDocumentState export preserved in source", () => {
    expect(readFileSync("server/api/chat/document-memory.ts", "utf8")).toContain("export function createDocumentState")
  })
})
