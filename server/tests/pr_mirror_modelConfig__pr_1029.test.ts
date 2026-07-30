import { describe, expect, test } from "bun:test"
import { getModelConfigurations } from "@/ai/modelConfig"
import { Models } from "@/ai/types"

process.env.ENCRYPTION_KEY ??= "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA="
process.env.SERVICE_ACCOUNT_ENCRYPTION_KEY ??= "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA="

describe("suite_67454a", () => {
  test("f2p_1d4b67", () => {
    const cfg = getModelConfigurations("" as any)
    for (const modelKey of [Models.Vertex_Claude_3_7_Sonnet, Models.Vertex_Claude_3_5_Sonnet]) {
      expect(cfg[modelKey]).toBeUndefined()
    }
  })

  test("f2p_82649a", () => {
    const cfg = getModelConfigurations("xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx" as any)
    for (const modelKey of [Models.Vertex_Claude_3_7_Sonnet, Models.Vertex_Claude_3_5_Sonnet]) {
      expect(cfg[modelKey]).toBeUndefined()
    }
  })

  test("f2p_676813", () => {
    const cfg = getModelConfigurations(null as any)
    for (const modelKey of [Models.Vertex_Claude_3_7_Sonnet, Models.Vertex_Claude_3_5_Sonnet]) {
      expect(cfg[modelKey]).toBeUndefined()
    }
  })

  test("f2p_651379", () => {
    const cfg = getModelConfigurations()
    for (const modelKey of [Models.Vertex_Claude_3_7_Sonnet, Models.Vertex_Claude_3_5_Sonnet]) {
      expect(cfg[modelKey]).toBeUndefined()
    }
  })

})

describe("suite_9edc09", () => {
  test("f2p_337624", () => {
    const cfg = getModelConfigurations()
    for (const modelKey of [Models.Vertex_Claude_3_7_Sonnet, Models.Vertex_Claude_3_5_Sonnet]) {
      expect(cfg[modelKey]).toBeUndefined()
    }
  })

})
