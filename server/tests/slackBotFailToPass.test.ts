import { describe, expect, test, beforeEach } from "bun:test"
import { processSlackEvent, mocks, resetMocks } from "./slackHarness"

const appMention = (text = "<@bot> /agents", overrides: Record<string, any> = {}) =>
  processSlackEvent({
    type: "app_mention",
    user: "U1",
    text,
    channel: "C1",
    ts: "123.45",
    ...overrides,
  })

const noIntegrationAgent = {
  id: "ag1",
  name: "agentx",
  externalId: "a1",
  isPublic: true,
  model: "Auto",
  description: "A test agent with no app integrations",
  appIntegrations: {},
}

describe("slack bot: conversation threading and no-integration agent handling", () => {
  beforeEach(() => resetMocks())

  test("mentions new to a thread start a reply thread at the originating message", async () => {
    await appMention()

    // A new conversation (no prior thread) must be started as its own thread,
    // anchored at the timestamp of the message that mentioned the bot.
    const threadStart = mocks.postMessage.mock.calls.find(
      (c: any) => c[0] && c[0].thread_ts === "123.45",
    )
    expect(threadStart).toBeDefined()
    expect(threadStart[0].channel).toBe("C1")
  })

  test("validation errors are replied to inside the originating thread", async () => {
    // User has no visible email, so user validation fails.
    mocks.usersInfo.mockImplementation(async () => ({
      ok: true,
      user: { profile: {} },
    }))

    await appMention()

    expect(mocks.postEphemeral.mock.calls.length).toBeGreaterThan(0)
    const errorReply = mocks.postEphemeral.mock.calls[0]
    expect(errorReply[0]).toMatchObject({ thread_ts: "123.45" })
  })

  test("an agent with no app integrations is answered through the no-integration provider", async () => {
    mocks.getUserAccessibleAgents.mockImplementation(async () => [noIntegrationAgent])
    mocks.getUserAndWorkspaceByEmail.mockImplementation(async () => ({
      user: { id: "u1", timeZone: "UTC" },
      workspace: { id: "w1" },
    }))
    mocks.getAgentByExternalIdWithPermissionCheck.mockImplementation(async () => ({
      externalId: "a1",
      name: "agentx",
      model: "Auto",
      prompt: "system prompt",
    }))
    mocks.generateSearchQueryOrAnswerFromConversation.mockImplementation(
      async function* () {
        yield {
          text: JSON.stringify({
            queryRewrite: "what is the answer",
            type: "search",
            filters: {},
          }),
        }
      },
    )
    mocks.agentWithNoIntegrationsQuestion.mockImplementation(async function* () {
      yield { text: "The standalone agent answer." }
    })
    mocks.UnderstandMessageAndAnswer.mockImplementation(async () => {
      throw new Error("UnderstandMessageAndAnswer must not be used for no-integration agents")
    })

    await appMention("<@bot> /agentx what is the answer")

    expect(mocks.agentWithNoIntegrationsQuestion.mock.calls.length).toBeGreaterThan(0)
    expect(mocks.UnderstandMessageAndAnswer.mock.calls.length).toBe(0)
  })
})
