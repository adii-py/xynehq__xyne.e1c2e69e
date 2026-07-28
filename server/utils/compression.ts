const TRACE_FIELD_BLOCKLIST = new Set([
  "metadata",
  "timestamp",
  "duration",
  "parentId",
])

function stripTraceFields(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map(stripTraceFields)
  }
  if (value !== null && typeof value === "object") {
    const result: Record<string, unknown> = {}
    for (const [key, val] of Object.entries(value)) {
      if (TRACE_FIELD_BLOCKLIST.has(key)) {
        continue
      }
      result[key] = stripTraceFields(val)
    }
    return result
  }
  return value
}

function prepareTraceJson(json: string): string {
  const parsed = JSON.parse(json)
  const stripped = stripTraceFields(parsed)
  return JSON.stringify(stripped)
}

export function compressTraceJson(json: string): Buffer {
  try {
    const prepared = prepareTraceJson(json)
    const compressed = Bun.gzipSync(prepared)
    const buffer = Buffer.from(compressed)
    return buffer
  } catch (err) {
    console.error("Compression failed:", err)
    throw new Error("Failed to compress trace JSON")
  }
}

export function decompressTraceJson(buffer: Buffer): string {
  try {
    const decompressed = Bun.gunzipSync(new Uint8Array(buffer))
    const jsonString = new TextDecoder().decode(decompressed)
    return jsonString
  } catch (err) {
    console.error("Decompression failed:", err)
    throw new Error("Failed to decompress trace JSON")
  }
}
