import { describe, expect, test } from "bun:test"
import {
  extractUserIdsFromBlocks,
  formatSlackSpecialMentions,
} from "@/integrations/slack"

describe("extractUserIdsFromBlocks", () => {
  test("returns empty array when message has no blocks", () => {
    expect(extractUserIdsFromBlocks({} as any)).toEqual([])
  })

  test("extracts user ids from rich_text blocks", () => {
    const message = {
      blocks: [
        {
          type: "rich_text",
          elements: [
            {
              elements: [
                { type: "user", user_id: "U123" },
                { type: "text", text: "hello" },
                { type: "user", user_id: "U456" },
              ],
            },
          ],
        },
      ],
    }
    expect(extractUserIdsFromBlocks(message as any)).toEqual(["U123", "U456"])
  })

  test("ignores non-rich-text blocks", () => {
    const message = {
      blocks: [{ type: "section", elements: [{ type: "user", user_id: "U999" }] }],
    }
    expect(extractUserIdsFromBlocks(message as any)).toEqual([])
  })
})

describe("formatSlackSpecialMentions", () => {
  test("replaces special channel and here mentions", () => {
    const channelMap = new Map([["C123", "engineering"]])
    const result = formatSlackSpecialMentions(
      "Hey <!channel> and <!here>",
      channelMap,
      "C123",
    )
    expect(result).toBe("Hey @channel and @here")
  })

  test("resolves channel ids to channel names", () => {
    const channelMap = new Map([["C456", "design"]])
    const result = formatSlackSpecialMentions(
      "See <#C456|> for details",
      channelMap,
      "C999",
    )
    expect(result).toBe("See #design for details")
  })

  test("falls back to unknown channel when id is not in the map", () => {
    const result = formatSlackSpecialMentions(
      "Check <#C999|>",
      new Map(),
      "C123",
    )
    expect(result).toBe("Check #unknown-channel")
  })
})
