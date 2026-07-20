
import { describe, expect, test } from "bun:test"
describe("independent bug evidence", () => {
  test("tracer CustomTracer export available", async () => { const mod = await import("@/tracer"); expect(typeof mod.CustomTracer).toBe("function") })
  test("tracer span lifecycle without langfuse", async () => {
    const { CustomTracer } = await import("@/tracer")
    const tracer = new CustomTracer("evidence-trace")
    const span = tracer.startSpan("child")
    tracer.endSpan(span)
    expect(span.name).toBe("child")
  })
})
describe("unaffected business invariants", () => {
  test("tracer getTracer module workflow", async () => { const { getTracer } = await import("@/tracer"); expect(getTracer("evidence-module").startSpan("probe").name).toBe("probe") })
  test("tracer getTracer export stable", async () => { const mod = await import("@/tracer"); expect(typeof mod.getTracer).toBe("function") })
})
