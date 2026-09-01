import { mock } from "bun:test"

process.env.SLACK_BOT_TOKEN = "xoxb-testtoken"
process.env.SLACK_APP_TOKEN = "xapp-testtoken"

export const defaultUser = {
  id: "u1",
  email: "slack-user@example.com",
  workspaceId: 1,
  workspaceExternalId: "ws1",
}

export const mocks = {
  postMessage: mock(),
  postEphemeral: mock(),
  usersInfo: mock(),
  conversationsInfo: mock(),
  conversationsJoin: mock(),
  authTest: mock(),
  getUserByEmail: mock(),
  getUserAndWorkspaceByEmail: mock(),
  getChatByExternalId: mock(),
  insertChat: mock(),
  insertMessage: mock(),
  getChatMessagesBefore: mock(),
  getMessageByExternalId: mock(),
  getAgentByExternalIdWithPermissionCheck: mock(),
  getUserAccessibleAgents: mock(),
  UnderstandMessageAndAnswer: mock(),
  generateSearchQueryOrAnswerFromConversation: mock(),
  agentWithNoIntegrationsQuestion: mock(),
  userContext: mock(),
  SearchApi: mock(),
}

const mockWebClient = {
  chat: { postMessage: mocks.postMessage, postEphemeral: mocks.postEphemeral },
  users: { info: mocks.usersInfo },
  conversations: { info: mocks.conversationsInfo, join: mocks.conversationsJoin },
  auth: { test: mocks.authTest },
}

mock.module("@slack/web-api", () => ({
  WebClient: class {
    constructor() {
      return mockWebClient
    }
  },
}))

mock.module("@slack/socket-mode", () => ({
  SocketModeClient: class {},
  LogLevel: {},
}))

mock.module("@/logger", () => {
  const noop = () => {}
  const logger = {
    error: noop,
    info: noop,
    warn: noop,
    debug: noop,
    child: () => logger,
  }
  return {
    Subsystem: {},
    getLogger: () => logger,
    getLoggerWithChild: () => logger,
    LogMiddleware: () => async (c: any, next: any) => {
      await next()
    },
  }
})

mock.module("@/config", () => ({
  default: { defaultBestModel: "gpt-4o-mini" },
}))

mock.module("@/db/client", () => ({
  db: {},
}))

mock.module("@/db/user", () => ({
  getUserByEmail: (email: string) => mocks.getUserByEmail(email),
  getUserAndWorkspaceByEmail: (...a: any[]) => mocks.getUserAndWorkspaceByEmail(...a),
}))

mock.module("@/db/chat", () => ({
  getChatByExternalId: (...a: any[]) => mocks.getChatByExternalId(...a),
  insertChat: (...a: any[]) => mocks.insertChat(...a),
}))

mock.module("@/db/message", () => ({
  insertMessage: (...a: any[]) => mocks.insertMessage(...a),
  getChatMessagesBefore: (...a: any[]) => mocks.getChatMessagesBefore(...a),
  getMessageByExternalId: (...a: any[]) => mocks.getMessageByExternalId(...a),
}))

mock.module("@/db/agent", () => ({
  getAgentByExternalIdWithPermissionCheck: (...a: any[]) =>
    mocks.getAgentByExternalIdWithPermissionCheck(...a),
}))

mock.module("@/db/userAgentPermission", () => ({
  getUserAccessibleAgents: (...a: any[]) => mocks.getUserAccessibleAgents(...a),
}))

mock.module("@/api/search", () => ({
  SearchApi: (...a: any[]) => mocks.SearchApi(...a),
}))

mock.module("@/api/chat/chat", () => ({
  UnderstandMessageAndAnswer: (...a: any[]) => mocks.UnderstandMessageAndAnswer(...a),
}))

mock.module("@/api/chat/agents", () => ({
  checkAgentWithNoIntegrations: (agent: any) => {
    if (!agent?.appIntegrations) return true
    if (typeof agent.appIntegrations === "object") {
      if (Object.keys(agent.appIntegrations).length === 0) return true
      return Object.values(agent.appIntegrations).every(
        (c: any) => !c.selectedAll && (!c.itemIds || c.itemIds.length === 0),
      )
    }
    return false
  },
}))

mock.module("@/ai/provider", () => ({
  generateSearchQueryOrAnswerFromConversation: (...a: any[]) =>
    mocks.generateSearchQueryOrAnswerFromConversation(...a),
  agentWithNoIntegrationsQuestion: (...a: any[]) =>
    mocks.agentWithNoIntegrationsQuestion(...a),
}))

mock.module("@/ai/context", () => ({
  userContext: (...a: any[]) => mocks.userContext(...a),
}))

mock.module("@/tracer", () => ({
  getTracer: () => ({
    startSpan: () => ({ setAttribute: mock(), end: mock(), setStatus: mock() }),
  }),
}))

export const { processSlackEvent } = await import("@/integrations/slack/client")

const emptyGenerator = async function* () {}

export const resetMocks = () => {
  for (const key of Object.keys(mocks) as (keyof typeof mocks)[]) {
    mocks[key].mockReset()
  }
  mocks.usersInfo.mockImplementation(async () => ({
    ok: true,
    user: { profile: { email: defaultUser.email } },
  }))
  mocks.conversationsInfo.mockImplementation(async () => ({
    ok: true,
    channel: { is_im: false, is_channel: false, is_private: false },
  }))
  mocks.authTest.mockImplementation(async () => ({ user_id: "BOT1" }))
  mocks.getUserByEmail.mockImplementation(async () => [defaultUser])
  mocks.getUserAndWorkspaceByEmail.mockImplementation(async () => null)
  mocks.getChatByExternalId.mockImplementation(async () => ({
    id: "chat1",
    externalId: "C1",
  }))
  mocks.insertChat.mockImplementation(async () => ({ id: "chat1", externalId: "C1" }))
  mocks.insertMessage.mockImplementation(async () => ({
    id: "m1",
    externalId: "msg-ext-1",
    message: "response",
  }))
  mocks.getChatMessagesBefore.mockImplementation(async () => [])
  mocks.getMessageByExternalId.mockImplementation(async () => null)
  mocks.getAgentByExternalIdWithPermissionCheck.mockImplementation(async () => null)
  mocks.getUserAccessibleAgents.mockImplementation(async () => [])
  mocks.generateSearchQueryOrAnswerFromConversation.mockImplementation(emptyGenerator)
  mocks.agentWithNoIntegrationsQuestion.mockImplementation(emptyGenerator)
  mocks.userContext.mockImplementation((uw: any) => ({
    userId: uw?.user?.id,
    workspaceId: uw?.workspace?.id,
  }))
  mocks.SearchApi.mockImplementation(async () => new Response("{}", { status: 200 }))
  mocks.UnderstandMessageAndAnswer.mockImplementation(async () => {
    throw new Error("UnderstandMessageAndAnswer should not be invoked in these scenarios")
  })
}
