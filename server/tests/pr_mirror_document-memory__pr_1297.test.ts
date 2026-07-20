import { describe, expect, test } from "bun:test"
import { createSyntheticDocFromChatMemory } from "@/api/chat/document-memory"

process.env.ENCRYPTION_KEY ??= "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA="
process.env.SERVICE_ACCOUNT_ENCRYPTION_KEY ??= "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA="

describe("createSyntheticDocFromChatMemory Structural Integrity (Pure Runtime Verification)", () => {
  test("handles edge case inputs: empty summary, unicode, long strings", () => {
    // Empty summary
    const emptyResult = createSyntheticDocFromChatMemory("", {
      chatId: "chat-123",
      turnNumber: 5,
    })
    expect(emptyResult).toBeDefined()
    expect(emptyResult.docId).toContain("chat-memory:")
    expect(emptyResult.chunks.size).toBeGreaterThanOrEqual(0)

    // Unicode content
    const unicodeResult = createSyntheticDocFromChatMemory("日本語テスト 🎉 café résumé", {
      chatId: "chat-unicode",
      turnNumber: 1,
    })
    expect(unicodeResult).toBeDefined()
    expect(unicodeResult.source.title).toContain("Chat Memory")

    // Long summary
    const longSummary = "a".repeat(10000)
    const longResult = createSyntheticDocFromChatMemory(longSummary, {
      chatId: "chat-long",
      turnNumber: 999,
    })
    expect(longResult).toBeDefined()
    expect(longResult.docId).toContain("chat-long")
  })

  test("returns correct DocumentState shape with required fields", () => {
    const result = createSyntheticDocFromChatMemory("Test summary content", {
      chatId: "test-chat-456",
      turnNumber: 3,
      query: "test query",
    })

    // Structural assertions - must have these fields
    expect(typeof result.docId).toBe("string")
    expect(result.docId.startsWith("chat-memory:")).toBe(true)
    
    expect(result.source).toBeDefined()
    expect(typeof result.source.docId).toBe("string")
    expect(typeof result.source.title).toBe("string")
    
    expect(result.chunks).toBeInstanceOf(Map)
    expect(Array.isArray(result.signals)).toBe(true)
    expect(typeof result.maxScore).toBe("number")
    expect(typeof result.relevanceScore).toBe("number")
    
    // Synthetic flag should be set
    expect(result.isSynthetic).toBe(true)
  })
})

describe("createSyntheticDocFromChatMemory behavioral regression", () => {
  test("multiple calls with same chatId and turnNumber generate unique docIds (sequence counter)", () => {
    // This test catches the bug where docId only uses turnNumber, causing collisions
    const chatId = "collision-test-chat"
    const turnNumber = 42

    const doc1 = createSyntheticDocFromChatMemory("First summary", {
      chatId,
      turnNumber,
    })

    const doc2 = createSyntheticDocFromChatMemory("Second summary", {
      chatId,
      turnNumber,
    })

    const doc3 = createSyntheticDocFromChatMemory("Third summary", {
      chatId,
      turnNumber,
    })

    // On fixed code: each call increments sequence counter, producing unique IDs
    // On buggy code: all three produce the same docId (chat-memory:collision-test-chat:42)
    const ids = [doc1.docId, doc2.docId, doc3.docId]
    const uniqueIds = new Set(ids)

    // Fixed code: 3 unique IDs due to sequence counter
    // Buggy code: 1 unique ID (all same) - this assertion will fail on buggy
    expect(uniqueIds.size).toBe(3)
    expect(doc1.docId).not.toBe(doc2.docId)
    expect(doc2.docId).not.toBe(doc3.docId)
  })

  test("docId contains unique invocation identifier not just turnNumber", () => {
    const result = createSyntheticDocFromChatMemory("Test content", {
      chatId: "invocation-test",
      turnNumber: 7,
    })

    // Fixed code: docId like "chat-memory:invocation-test:seq:7:0" or with toolCallId
    // Buggy code: docId is exactly "chat-memory:invocation-test:7"
    
    // The buggy code produces a docId ending with just the turn number
    // The fixed code produces a docId with additional unique identifier
    const docIdParts = result.docId.split(":")
    
    // On fixed code, there should be more segments due to seq:turn:counter or toolCallId
    // On buggy code, it's just chat-memory:chatId:turnNumber (3 parts)
    expect(docIdParts.length).toBeGreaterThan(3)
    
    // Should contain either "seq" pattern or have more segments indicating uniqueness
    const hasSeqPattern = result.docId.includes(":seq:")
    const hasMultipleSegments = docIdParts.length >= 4
    
    expect(hasSeqPattern || hasMultipleSegments).toBe(true)
  })

  test("chunk keys use stable index format not content hash", () => {
    const summary = "This is a test summary for chunk key verification"
    const result = createSyntheticDocFromChatMemory(summary, {
      chatId: "chunk-key-test",
      turnNumber: 1,
    })

    const chunkKeys = Array.from(result.chunks.keys())
    
    // Fixed code: uses "i:0" format for chunk keys
    // Buggy code: uses "c:{hash}" format based on content hash
    
    // There should be at least one chunk
    expect(chunkKeys.length).toBeGreaterThan(0)
    
    // Check that chunk keys use index format, not content hash format
    for (const key of chunkKeys) {
      // Fixed code uses "i:0", "i:1", etc.
      // Buggy code uses "c:{number}" (hash-based)
      expect(key.startsWith("i:")).toBe(true)
      expect(key.startsWith("c:")).toBe(false)
    }
  })

  test("consecutive calls produce sequentially numbered docIds", () => {
    const chatId = "sequential-test"
    const turnNumber = 10

    // Create multiple docs and check for sequence pattern
    const docs = []
    for (let i = 0; i < 5; i++) {
      docs.push(createSyntheticDocFromChatMemory(`Summary ${i}`, {
        chatId,
        turnNumber,
      }))
    }

    // Extract sequence numbers from docIds if using seq:turn:counter pattern
    // Fixed code: chat-memory:sequential-test:seq:10:0, :seq:10:1, etc.
    // Buggy code: all are chat-memory:sequential-test:10
    
    const sequenceNumbers: number[] = []
    for (const doc of docs) {
      const match = doc.docId.match(/:seq:\d+:(\d+)$/)
      if (match) {
        sequenceNumbers.push(parseInt(match[1], 10))
      }
    }

    // If we found sequence pattern, verify they're sequential
    if (sequenceNumbers.length === 5) {
      expect(sequenceNumbers).toEqual([0, 1, 2, 3, 4])
    } else {
      // If no sequence pattern found, this indicates the buggy code
      // All docIds should be different somehow (toolCallId fallback?)
      const allSame = docs.every(d => d.docId === docs[0].docId)
      expect(allSame).toBe(false) // Should not all be identical
    }
  })
})
