import { describe, expect, test, beforeEach, beforeAll } from "bun:test"
import {
  setCallMocks,
  getCallsApi,
  makeContext,
  callEndpoint,
  getDbUpdates,
  makeUserId,
} from "./helpers/callApiMocks"

const CALLER_EMAIL = "leaver@example.com"
const CALL_ID = "99999999-8888-4777-8666-555555555555"
const CALL_RECORD_ID = 77

const baseUser = (id: string) => ({
  id,
  email: CALLER_EMAIL,
  externalId: "ext-leaver",
  name: "Leaver",
})

const baseCall = (createdByUserId: string) => ({
  id: CALL_RECORD_ID,
  externalId: CALL_ID,
  createdByUserId,
  startedAt: new Date(),
  endedAt: null,
  deletedAt: null,
  roomLink: "https://room",
  callType: "video",
})

describe("LeaveCallApi authorization", () => {
  beforeAll(async () => {
    setCallMocks({ user: null, call: null, participant: null, invited: null })
    getDbUpdates().length = 0
    await getCallsApi()
  })

  beforeEach(() => {
    setCallMocks({
      user: baseUser(makeUserId(11)),
      call: baseCall(makeUserId(11)),
      participant: null,
      invited: null,
    })
    getDbUpdates().length = 0
  })

  test("a user who is neither creator, participant, nor invited is rejected with 403", async () => {
    const api = await getCallsApi()
    setCallMocks({
      user: baseUser(makeUserId(11)),
      call: baseCall(makeUserId(22)), // caller is NOT the creator
      participant: null,
      invited: null,
    })

    const result = await callEndpoint(
      api.LeaveCallApi,
      makeContext(CALLER_EMAIL, { callId: CALL_ID }),
    )

    expect(result.status).toBe(403)
  })

  test("a call for an unknown user returns 404", async () => {
    const api = await getCallsApi()
    setCallMocks({ user: null, call: null, participant: null, invited: null })

    const result = await callEndpoint(
      api.LeaveCallApi,
      makeContext(CALLER_EMAIL, { callId: CALL_ID }),
    )

    expect(result.status).toBe(404)
  })
})
