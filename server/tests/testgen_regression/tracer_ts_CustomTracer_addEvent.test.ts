import { describe, it, expect, mock } from "bun:test"
import { installTestgenHarnessMocks } from "./_testgenHarnessMocks"
installTestgenHarnessMocks()

describe("tracer.ts::CustomTracer.addEvent", () => {
  it("CustomTracer_addEvent throw case 0", async () => {
    const mod = await import("@/tracer");
    await expect(async () => { await inst.addEvent({"name": "test", "traceId": "test", "spanId": "test", "parentSpanId": "test", "startTime": 1, "endTime": 1, "duration": 1, "attributes": {}, "events": {"name": "test", "timestamp": 1, "attributes": {"key": "test"}}, "key": "test", "__truncated_keys__": 1}, "test", null); }).toThrow();
  });
});
