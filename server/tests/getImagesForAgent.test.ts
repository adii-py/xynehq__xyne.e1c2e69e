import { mock } from "bun:test"
import { describe, expect, test } from "bun:test"

// Capture logger side effects so we can assert no phantom read is attempted.
const errorCalls: string[] = []
const warnCalls: string[] = []

mock.module("@/logger", () => {
  const logger: any = {
    info: () => {},
    warn: (...args: unknown[]) => {
      warnCalls.push(args.map(String).join(" "))
    },
    error: (...args: unknown[]) => {
      errorCalls.push(args.map(String).join(" "))
    },
  }
  return {
    getLoggerWithChild: () => () => logger,
    Subsystem: { Chat: "Chat" },
  }
})

import { promises as fsPromises } from "node:fs"
import { beforeEach } from "bun:test"
import { getImagesForAgent } from "@/api/chat/pi-mono/attachments"

describe("getImagesForAgent", () => {
  beforeEach(() => {
    errorCalls.length = 0
    warnCalls.length = 0
  })

  test("returns the image for every valid file id without any extra read", async () => {
    ;(fsPromises as any).readdir = async () => ["0.png"]
    ;(fsPromises as any).readFile = async (p: unknown) =>
      Buffer.from("hello-world")

    const result = await getImagesForAgent(["a"], "person@example.com")

    expect(result).toHaveLength(1)
    expect(result[0]).toEqual({
      type: "image",
      data: Buffer.from("hello-world").toString("base64"),
      mimeType: "image/png",
    })
    // The fixed implementation reads exactly the provided file ids and never
    // attempts to read a phantom (out-of-range) file id, so no error is logged.
    expect(errorCalls).toHaveLength(0)
  })

  test("returns an empty list for empty input without attempting a read", async () => {
    let readdirCalls = 0
    ;(fsPromises as any).readdir = async () => {
      readdirCalls++
      return ["0.png"]
    }
    ;(fsPromises as any).readFile = async (p: unknown) => Buffer.from("x")

    const result = await getImagesForAgent([], "person@example.com")

    expect(result).toEqual([])
    expect(readdirCalls).toBe(0)
    expect(errorCalls).toHaveLength(0)
  })
})
