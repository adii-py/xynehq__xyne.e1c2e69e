import { compressTraceJson, decompressTraceJson } from "@/utils/compression"
import { describe, expect, test } from "bun:test"

function captureInfoCalls(): { calls: string[]; restore: () => void } {
  const original = console.info
  const calls: string[] = []
  console.info = (...args: unknown[]) => {
    calls.push(
      args
        .map((a) =>
          typeof a === "string" ? a : JSON.stringify(a),
        )
        .join(" "),
    )
  }
  return {
    calls,
    restore: () => {
      console.info = original
    },
  }
}

describe("tx timing logs", () => {
  test("compressTraceJson emits a [TX-TIMING] log with input and output sizes", () => {
    const cap = captureInfoCalls()
    try {
      const input = JSON.stringify({
        type: "llm",
        messages: Array.from({ length: 200 }, (_, i) => ({
          id: i,
          role: "assistant",
          content: `sample message body number ${i} for timing instrumentation`,
        })),
      })
      const buffer = compressTraceJson(input)
      cap.restore()

      const timing = cap.calls.find((c) => c.includes("[TX-TIMING] compressTraceJson"))
      expect(timing).toBeDefined()
      expect(timing).toContain(`inputSize=${input.length}`)
      expect(timing).toContain(`outputSize=${buffer.length}`)
      expect(timing).toContain("duration=")
    } finally {
      cap.restore()
    }
  })

  test("compressTraceJson still emits a timing log for empty input (edge path)", () => {
    const cap = captureInfoCalls()
    try {
      const buffer = compressTraceJson("")
      cap.restore()

      const timing = cap.calls.find((c) => c.includes("[TX-TIMING] compressTraceJson"))
      expect(timing).toBeDefined()
      expect(timing).toContain("inputSize=0")
      expect(buffer).toBeInstanceOf(Buffer)
    } finally {
      cap.restore()
    }
  })

  test("decompressTraceJson emits a [TX-TIMING] log after decompression", () => {
    const input = JSON.stringify({ result: "payload", values: [1, 2, 3, 4, 5] })
    const compressed = compressTraceJson(input)

    const cap = captureInfoCalls()
    try {
      const restored = decompressTraceJson(compressed)
      cap.restore()

      const timing = cap.calls.find((c) => c.includes("[TX-TIMING] decompressTraceJson"))
      expect(timing).toBeDefined()
      expect(timing).toContain(`inputSize=${compressed.length}`)
      expect(timing).toContain(`outputSize=${restored.length}`)
      expect(timing).toContain("duration=")
    } finally {
      cap.restore()
    }
  })
})
