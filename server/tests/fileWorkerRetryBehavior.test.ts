import { describe, expect, test, mock } from "bun:test"

// ---------------------------------------------------------------------------
// Held-out regression tests for initFileProcessingWorker (the non-PDF file
// worker). This worker's error propagation behavior is stable and unaffected
// by the PDF worker fix. Only I/O (processJob, boss.work, logger, config) is
// mocked; we assert observable handler behavior through the boss.work seam.
// ---------------------------------------------------------------------------

let processJobImpl: (job: { data: any }) => Promise<unknown> = () =>
  Promise.resolve()

const capturedHandlers = new Map<string, (jobs: any[]) => Promise<unknown>>()

const mockLogger = {
  info: mock(() => {}),
  error: mock(() => {}),
  warn: mock(() => {}),
  debug: mock(() => {}),
}

mock.module("@/logger", () => ({ getLogger: () => mockLogger }))
mock.module("@/types", () => ({
  Subsystem: { Queue: "queue" },
  ProcessingJobType: {
    FILE: "file",
    COLLECTION: "collection",
    FOLDER: "folder",
  },
}))
mock.module("@/utils", () => ({
  getErrorMessage: (e: unknown) =>
    e instanceof Error ? e.message : String(e),
}))
mock.module("@/config", () => ({
  default: { fileProcessingTeamSize: 1, pdfFileProcessingTeamSize: 1 },
}))
mock.module("@/queue", () => ({
  boss: {
    work: (queue: string, optsOrHandler: any, maybeHandler?: any) => {
      const handler =
        typeof optsOrHandler === "function" ? optsOrHandler : maybeHandler
      capturedHandlers.set(queue, handler)
      return Promise.resolve()
    },
  },
}))
mock.module("@/queue/api-server-queue", () => ({
  FileProcessingQueue: "file-processing",
  PdfFileProcessingQueue: "file-processing-pdf",
}))
mock.module("@/queue/fileProcessor", () => ({
  processJob: (job: { data: any }) => processJobImpl(job),
}))

const { initFileProcessingWorker } = await import("@/worker")

describe("initFileProcessingWorker stable error propagation", () => {
  test("resolves the batch when every job succeeds", async () => {
    processJobImpl = () => Promise.resolve()
    await initFileProcessingWorker()
    const handler = capturedHandlers.get("file-processing")!
    expect(handler).toBeDefined()

    const job = { id: "ok", data: { fileId: "f1", type: "file" } }
    await expect(handler([job])).resolves.toBeUndefined()
  })

  test("propagates a failed file job so pg-boss can retry it", async () => {
    processJobImpl = () => Promise.reject(new Error("boom"))
    await initFileProcessingWorker()
    const handler = capturedHandlers.get("file-processing")!

    const job = { id: "fail", data: { fileId: "f2", type: "file" } }
    await expect(handler([job])).rejects.toThrow("boom")
  })
})
