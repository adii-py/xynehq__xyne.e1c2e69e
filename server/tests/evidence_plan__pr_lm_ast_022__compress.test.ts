import { describe, expect, test } from "bun:test"
import { compressTraceJson, decompressTraceJson } from "@/utils/compression"

process.env.ENCRYPTION_KEY ??= "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA="
process.env.SERVICE_ACCOUNT_ENCRYPTION_KEY ??= "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA="

describe("suite_b762bb", () => {
  test("f2p_3f510f", () => {
    const input = JSON.stringify({ id: "trace-1", spans: [{ name: "a" }] })
    const out = compressTraceJson(input)
    expect(Buffer.isBuffer(out)).toBe(true)
    expect(out.byteLength).toBeGreaterThan(2)
  })

  test("f2p_7856f2", () => {
    const input = JSON.stringify({ id: "run-1", metadata: { user: "alice" }, timestamp: 42 })
    const compressed = compressTraceJson(input)
    const raw = decompressTraceJson(compressed)
    expect(JSON.parse(raw)).toStrictEqual(JSON.parse(input))
  })

  test("f2p_69c80b", () => {
    const input = JSON.stringify({ id: "run-1", spans: [{ name: "a", parentId: "p1" }] })
    const raw = decompressTraceJson(compressTraceJson(input))
    expect(JSON.parse(raw).spans[0]?.parentId).toBe("p1")
  })

})

describe("suite_1f2067", () => {
  test("f2p_be8689", () => {
    const input = "42"
    const out = compressTraceJson(input)
    expect(decompressTraceJson(out)).toBe(input)
  })

  test("f2p_59f5cb", () => {
    const payload = JSON.stringify({ tags: ["stable"], version: 1 })
    expect(decompressTraceJson(compressTraceJson(payload))).toBe(payload)
  })

})
