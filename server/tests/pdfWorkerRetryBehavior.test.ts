import { describe, expect, test, mock } from "bun:test"

// ---------------------------------------------------------------------------
// Held-out behavioral tests for initPdfFileProcessingWorker error handling.
// The worker registers a handler with boss.work(); that handler delegates to
// processJob (file/db/vespa I/O) and must propagate failures so pg-boss can
// schedule retries. Only I/O (processJob, boss.work, logger, config) is mocked;
// we assert observable handler behavior through the boss.work registration seam.
// ---------------------------------------------------------------------------

// Per-test control of the processJob I/O seam.
let processJobImpl: (job: { data: any }) => Promise<unknown> = () =>
  Promise.reject(new Error("processing failed"))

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

const { initPdfFileProcessingWorker } = await import("@/worker")

describe("initPdfFileProcessingWorker error propagation", () => {
  test("propagates a failed PDF job so pg-boss can retry it", async () => {
    await initPdfFileProcessingWorker()
    const handler = capturedHandlers.get("file-processing-pdf")!
    expect(handler).toBeDefined()

    const job = { id: "j1", data: { fileId: "f1", type: "file" } }
    await expect(handler([job])).rejects.toThrow("processing failed")
  })

  test("propagates failures for jobs that omit the type (defaults to file)", async () => {
    await initPdfFileProcessingWorker()
    const handler = capturedHandlers.get("file-processing-pdf")!

    // No `type` field -> worker falls back to ProcessingJobType.FILE default.
    const job = { id: "j2", data: { fileId: "f2" } }
    await expect(handler([job])).rejects.toThrow("processing failed")
  })

  test("propagates a failure when a job in a multi-job batch rejects", async () => {
    await initPdfFileProcessingWorker()
    const handler = capturedHandlers.get("file-processing-pdf")!

    const okJob = { id: "ok", data: { fileId: "ok", type: "file" } }
    const badJob = { id: "bad", data: { fileId: "bad", type: "file" } }
    await expect(handler([okJob, badJob])).rejects.toThrow("processing failed")
  })
})
