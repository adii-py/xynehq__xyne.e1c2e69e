import { describe, expect, test } from "bun:test"
import { extractChainBreakClassifications } from "@/api/chat/utils"
import type { SelectMessage } from "@/db/schema/messages"

function classification(isFollowUp: boolean) {
  return {
    type: "SearchWithoutFilters",
    isFollowUp,
    filters: {},
    filterQuery: null,
    direction: null,
  }
}

function userMessage(message: string, classificationObj: unknown): SelectMessage {
  return {
    message,
    messageRole: "user",
    queryRouterClassification: classificationObj,
  } as unknown as SelectMessage
}

function assistantMessage(): SelectMessage {
  return {
    message: "assistant reply",
    messageRole: "assistant",
    queryRouterClassification: null,
  } as unknown as SelectMessage
}

describe("extractChainBreakClassifications", () => {
  test("records a chain break using the previous user message when a new topic starts", () => {
    const messages = [
      userMessage("What is the weather in Tokyo?", classification(false)),
      assistantMessage(),
      userMessage("Create a project plan", classification(false)),
      assistantMessage(),
    ]

    const result = extractChainBreakClassifications(messages)

    expect(result).toHaveLength(1)
    expect(result[0]).toMatchObject({
      messageIndex: 0,
      query: "What is the weather in Tokyo?",
    })
    expect(result[0].classification).toMatchObject({ isFollowUp: false })
  })

  test("does not record a chain break for a follow-up message", () => {
    const messages = [
      userMessage("What is the weather in Tokyo?", classification(false)),
      userMessage("And in Osaka?", classification(true)),
    ]

    const result = extractChainBreakClassifications(messages)

    expect(result).toEqual([])
  })

  test("returns the most recent chain break first when multiple topics break", () => {
    const messages = [
      userMessage("Topic one", classification(false)),
      assistantMessage(),
      userMessage("Topic two", classification(false)),
      assistantMessage(),
      userMessage("Topic three", classification(false)),
      assistantMessage(),
    ]

    const result = extractChainBreakClassifications(messages)

    expect(result.map((b) => b.messageIndex)).toEqual([2, 0])
    expect(result.map((b) => b.query)).toEqual(["Topic two", "Topic one"])
  })
})
