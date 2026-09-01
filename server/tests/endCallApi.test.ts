import { describe, expect, test, beforeEach, beforeAll } from "bun:test"
import {
  setCallMocks,
  getCallsApi,
  makeContext,
  callEndpoint,
  getDbUpdates,
  makeUserId,
} from "./helpers/callApiMocks"

const CALLER_EMAIL = "caller@example.com"
const CALL_ID = "11111111-2222-4333-8444-555555555555"
const CALL_RECORD_ID = 42

const baseUser = (id: string) => ({
  id,
  email: CALLER_EMAIL,
  externalId: "ext-caller",
  name: "Caller",
})

const baseCall = (createdByUserId: string) => ({
  id: CALL_RECORD_ID,
  externalId: CALL_ID,
  createdByUserId,
  startedAt: new Date(),
  endedAt: null,
  deletedAt: null,
  roomLink: "https://room",
  callType: "audio",
})

const participantFor = (userId: string) => ({
  id: 7,
  callId: CALL_RECORD_ID,
  userId,
  joinedAt: new Date(),
  leftAt: null,
})

describe("EndCallApi authorization", () => {
  beforeAll(async () => {
    // Load the module with an empty DB state so the import-time cleanup is a no-op.
    setCallMocks({ user: null, call: null, participant: null, invited: null })
    getDbUpdates().length = 0
    await getCallsApi()
  })

  beforeEach(() => {
    setCallMocks({
      user: baseUser(makeUserId(1)),
      call: baseCall(makeUserId(1)),
      participant: null,
      invited: null,
    })
    getDbUpdates().length = 0
  })

  test("a user who is neither creator nor participant is rejected with 403", async () => {
    const api = await getCallsApi()
    setCallMocks({
      user: baseUser(makeUserId(1)),
      call: baseCall(makeUserId(2)), // caller is NOT the creator
      participant: null, // and NOT a participant
      invited: null,
    })

    const result = await callEndpoint(
      api.EndCallApi,
      makeContext(CALLER_EMAIL, { callId: CALL_ID }),
    )

    expect(result.status).toBe(403)
    // The call must NOT be marked ended for an unauthorized user.
    expect(getDbUpdates().filter((u) => u.table === "calls")).toHaveLength(0)
  })

  test("the creator of a call can end their own call", async () => {
    const api = await getCallsApi()
    setCallMocks({
      user: baseUser(makeUserId(1)),
      call: baseCall(makeUserId(1)), // caller IS the creator
      participant: participantFor(makeUserId(1)), // and also recorded as a participant
      invited: null,
    })

    const result = await callEndpoint(
      api.EndCallApi,
      makeContext(CALLER_EMAIL, { callId: CALL_ID }),
    )

    expect(result.status).toBe(200)
    expect(result.body?.success).toBe(true)
    const callUpdates = getDbUpdates().filter((u) => u.table === "calls")
    expect(callUpdates).toHaveLength(1)
    expect(callUpdates[0]?.set).toHaveProperty("endedAt")
  })
})
