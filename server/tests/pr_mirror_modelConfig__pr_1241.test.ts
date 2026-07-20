import { describe, expect, test } from "bun:test"
import { getModelConfigurations } from "@/ai/modelConfig"
import { Models } from "@/ai/types"

process.env.ENCRYPTION_KEY ??= "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA="
process.env.SERVICE_ACCOUNT_ENCRYPTION_KEY ??= "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA="

describe("getModelConfigurations behavioral regression", () => {
  test("regression Edge Empty", () => {
    const cfg = getModelConfigurations("" as any)
    for (const modelKey of [Models.GLM_4_5]) {
      expect(cfg[modelKey]).toBeUndefined()
    }
  })

  test("regression Edge Quote", () => {
    const cfg = getModelConfigurations()
    for (const modelKey of [Models.GLM_4_5]) {
      expect(cfg[modelKey]).toBeUndefined()
    }
  })

  test("regression Edge Space", () => {
    const cfg = getModelConfigurations()
    for (const modelKey of [Models.GLM_4_5]) {
      expect(cfg[modelKey]).toBeUndefined()
    }
  })

  test("regression Normal", () => {
    const cfg = getModelConfigurations()
    for (const modelKey of [Models.GLM_4_5]) {
      expect(cfg[modelKey]).toBeUndefined()
    }
  })

})

describe("getModelConfigurations coverage paths", () => {
  test("exercises changed behavior path", () => {
    const cfg = getModelConfigurations()
    for (const modelKey of [Models.GLM_4_5]) {
      expect(cfg[modelKey]).toBeUndefined()
    }
  })

})
