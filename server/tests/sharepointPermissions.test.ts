/**
 * Held-out behavioral tests for getFilePermissionsSharepoint.
 *
 * These exercise the public export through a mocked Graph API call and assert
 * observable return values. Only the I/O boundary (makeGraphApiCall) is mocked.
 */
import { describe, expect, test, mock, beforeEach, afterEach } from "bun:test"

// Per-test control for the mocked Graph API call. The mock replaces the
// client module's makeGraphApiCall, which getFilePermissionsSharepoint calls.
let mockResponse: any
let mockError: Error | null

mock.module("../integrations/microsoft/client", () => ({
  makeGraphApiCall: async () => {
    if (mockError) throw mockError
    return mockResponse
  },
  downloadFileFromGraph: async () => Buffer.from(""),
}))

import { getFilePermissionsSharepoint } from "../integrations/microsoft/utils"

beforeEach(() => {
  mockResponse = undefined
  mockError = null
})

afterEach(() => {
  mock.restore()
})

function permissionWithLoginName(loginName: string) {
  return {
    grantedToV2: {
      siteUser: { loginName },
    },
  }
}

describe("getFilePermissionsSharepoint", () => {
  test("preserves the original casing of the extracted email", async () => {
    mockResponse = {
      value: [permissionWithLoginName("i:0#.f|membership|User.Name@Example.COM")],
    }

    const result = await getFilePermissionsSharepoint(
      {} as any,
      "file-1",
      "drive-1",
    )

    expect(result).toEqual(["User.Name@Example.COM"])
  })

  test("returns emails in the order they appear, without sorting", async () => {
    mockResponse = {
      value: [
        permissionWithLoginName("i:0#.f|membership|zoe@example.com"),
        permissionWithLoginName("i:0#.f|membership|alice@example.com"),
      ],
    }

    const result = await getFilePermissionsSharepoint(
      {} as any,
      "file-2",
      "drive-1",
    )

    expect(result).toEqual(["zoe@example.com", "alice@example.com"])
  })

  test("keeps emails that differ only by case as distinct entries", async () => {
    mockResponse = {
      value: [
        permissionWithLoginName("i:0#.f|membership|Alice@Example.com"),
        permissionWithLoginName("i:0#.f|membership|alice@example.com"),
      ],
    }

    const result = await getFilePermissionsSharepoint(
      {} as any,
      "file-3",
      "drive-1",
    )

    expect(result).toEqual(["Alice@Example.com", "alice@example.com"])
  })
})
