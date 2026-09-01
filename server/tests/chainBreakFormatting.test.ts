import { describe, expect, test } from "bun:test"
import { formatChainBreaksForPrompt } from "@/api/chat/utils"
import type { ChainBreakClassification } from "@/api/chat/utils"

function chainBreak(messageIndex: number, query: string): ChainBreakClassification {
  return {
    messageIndex,
    classification: {
      type: "SearchWithoutFilters",
      isFollowUp: false,
      filters: {},
      filterQuery: null,
      direction: null,
    },
    query,
  } as ChainBreakClassification
}

describe("formatChainBreaksForPrompt", () => {
  test("returns null when there are no chain breaks", () => {
    expect(formatChainBreaksForPrompt([])).toBeNull()
  })

  test("formats a single chain break with chain index one", () => {
    const result = formatChainBreaksForPrompt([chainBreak(0, "What is the weather?")])

    expect(result).toEqual({
      availableChainBreaks: [
        {
          chainIndex: 1,
          messageIndex: 0,
          originalQuery: "What is the weather?",
          classification: {
            type: "SearchWithoutFilters",
            isFollowUp: false,
            filters: {},
            filterQuery: null,
            direction: null,
          },
        },
      ],
      usage:
        "These are previous conversation chains that were broken. The current query might relate to one of these earlier topics.",
    })
  })

  test("formats multiple chain breaks preserving order with incrementing indices", () => {
    const result = formatChainBreaksForPrompt([
      chainBreak(4, "Later topic"),
      chainBreak(0, "Earlier topic"),
    ])

    expect(result?.availableChainBreaks.map((b) => b.chainIndex)).toEqual([1, 2])
    expect(result?.availableChainBreaks.map((b) => b.messageIndex)).toEqual([4, 0])
    expect(result?.availableChainBreaks.map((b) => b.originalQuery)).toEqual([
      "Later topic",
      "Earlier topic",
    ])
  })
})
