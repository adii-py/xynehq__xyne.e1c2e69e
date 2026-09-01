import { compressTraceJson, decompressTraceJson } from "@/utils/compression"
import { describe, expect, test } from "bun:test"

describe("trace json compression round-trip", () => {
  test("compressed buffer decompresses back to the original JSON string", () => {
    const input = JSON.stringify({
      traceId: "abc-123",
      root: { name: "root", children: [{ name: "child-a" }, { name: "child-b" }] },
    })
    const compressed = compressTraceJson(input)
    const restored = decompressTraceJson(compressed)
    expect(restored).toBe(input)
  })

  test("round-trip survives deeply nested / large payload and returns string", () => {
    const nested = { level0: { level1: { level2: { level3: { value: "deep" } } } } }
    const input = JSON.stringify({ items: Array.from({ length: 500 }, (_, i) => ({ ...nested, i })) })
    const restored = decompressTraceJson(compressTraceJson(input))
    expect(typeof restored).toBe("string")
    expect(JSON.parse(restored)).toEqual(JSON.parse(input))
  })

  test("decompressTraceJson throws a descriptive error on an invalid gzip buffer", () => {
    const garbage = Buffer.from("this is definitely not gzip compressed data")
    expect(() => decompressTraceJson(garbage)).toThrow("Failed to decompress trace JSON")
  })
})
