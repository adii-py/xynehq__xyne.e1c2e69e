import { describe, expect, test } from "bun:test"
import { getModelConfigurations } from "@/ai/modelConfig"
import { Models, AIProviders } from "@/ai/types"
import { checkAndYieldCitationsForAgent, formatFragmentsForLLM, textToCitationIndex } from "@/api/chat/pi-mono/tools/tool-utils"

process.env.ENCRYPTION_KEY ??= "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA="
process.env.SERVICE_ACCOUNT_ENCRYPTION_KEY ??= "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA="

describe("suite_b762bb", () => {
  test("f2p_157fbd", () => {
    const results = [{ id: 'frag-1', content: 'x', source: { docId: 'd1' }, score: 1 }]
    const stream = checkAndYieldCitationsForAgent('[1]', new Set(), results, null, '', null)
    return (async () => {
      const step = await stream[Symbol.asyncIterator]().next()
      expect(step.value?.citation?.index).toBe(1)
    })()
  })

  test("f2p_3fcb30", () => {
    const results = [{ id: 'frag-1', content: 'x', source: { docId: 'd1', url: 'http://x' }, score: 1 }]
    const stream = checkAndYieldCitationsForAgent('See K[1_2] here', new Set(), results, null, '', null)
    return (async () => {
      const step = await stream[Symbol.asyncIterator]().next()
      expect(step.value?.citation?.chunkIndex).toBe(2)
    })()
  })

  test("f2p_b20045", () => {
    const cfg = getModelConfigurations()
    const n = Object.values(cfg).filter((c) => c?.reasoning).length
    expect(n).toBeGreaterThan(3)
  })

})

describe("suite_1f2067", () => {
  test("f2p_1e530d", () => {
    textToCitationIndex.lastIndex = 0
    const matches = Array.from("See [1] and [2] here".matchAll(textToCitationIndex))
    expect(matches.map((m) => m[1])).toEqual(["1", "2"])
  })

  test("f2p_ea008c", () => {
    expect(formatFragmentsForLLM([], 0, 0)).toBe('No results found.')
  })

})
