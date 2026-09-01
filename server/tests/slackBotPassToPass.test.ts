import { describe, expect, test, beforeEach } from "bun:test"
import { processSlackEvent, mocks, resetMocks } from "./slackHarness"

const appMention = (text: string, overrides: Record<string, any> = {}) =>
  processSlackEvent({
    type: "app_mention",
    user: "U1",
    text,
    channel: "C1",
    ts: "123.45",
    ...overrides,
  })

describe("slack bot stable command behavior", () => {
  beforeEach(() => resetMocks())

  test("/agents with no accessible agents tells the user they have no access", async () => {
    mocks.getUserAccessibleAgents.mockImplementation(async () => [])

    await appMention("<@bot> /agents")

    expect(mocks.getUserAccessibleAgents.mock.calls.length).toBeGreaterThan(0)
    const reply = mocks.postEphemeral.mock.calls.find((c: any) =>
      String(c[0]?.text ?? "").includes("You don't have access to any agents yet"),
    )
    expect(reply).toBeDefined()
    expect(reply[0].channel).toBe("C1")
  })

  test("help lists the available commands", async () => {
    await appMention("<@bot> help")

    const help = mocks.postEphemeral.mock.calls.find((c: any) =>
      String(c[0]?.text ?? "").includes("Help - Available Commands"),
    )
    expect(help).toBeDefined()
    expect(help[0].user).toBe("U1")
  })
})
