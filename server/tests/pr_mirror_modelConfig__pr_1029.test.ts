import { describe, expect, test } from "bun:test"
import { getModelConfigurations } from "@/ai/modelConfig"
import { Models } from "@/ai/types"

process.env.ENCRYPTION_KEY ??= "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA="
process.env.SERVICE_ACCOUNT_ENCRYPTION_KEY ??= "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA="

describe("getModelConfigurations behavioral regression", () => {
  test("regression Edge Empty", () => {
    const cfg = getModelConfigurations("" as any)
    for (const modelKey of [Models.Vertex_Claude_3_7_Sonnet, Models.Vertex_Claude_3_5_Sonnet]) {
      expect(cfg[modelKey]).toBeUndefined()
    }
  })

  test("regression Edge Long", () => {
    const cfg = getModelConfigurations("xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx" as any)
    for (const modelKey of [Models.Vertex_Claude_3_7_Sonnet, Models.Vertex_Claude_3_5_Sonnet]) {
      expect(cfg[modelKey]).toBeUndefined()
    }
  })

  test("regression Edge Null", () => {
    const cfg = getModelConfigurations(null as any)
    for (const modelKey of [Models.Vertex_Claude_3_7_Sonnet, Models.Vertex_Claude_3_5_Sonnet]) {
      expect(cfg[modelKey]).toBeUndefined()
    }
  })

  test("regression Normal", () => {
    const cfg = getModelConfigurations()
    for (const modelKey of [Models.Vertex_Claude_3_7_Sonnet, Models.Vertex_Claude_3_5_Sonnet]) {
      expect(cfg[modelKey]).toBeUndefined()
    }
  })

})

describe("getModelConfigurations coverage paths", () => {
  test("exercises changed behavior path", () => {
    const cfg = getModelConfigurations()
    for (const modelKey of [Models.Vertex_Claude_3_7_Sonnet, Models.Vertex_Claude_3_5_Sonnet]) {
      expect(cfg[modelKey]).toBeUndefined()
    }
  })

})
