/**
 * Regression test for getFilePermissions (OneDrive permission extraction),
 * an adjacent stable export in the same module as getFilePermissionsSharepoint.
 *
 * Only the I/O boundary (makeGraphApiCall) is mocked; observable return values
 * are asserted.
 */
import { describe, expect, test, mock, beforeEach, afterEach } from "bun:test"

let mockResponse: any
let mockError: Error | null

mock.module("../integrations/microsoft/client", () => ({
  makeGraphApiCall: async () => {
    if (mockError) throw mockError
    return mockResponse
  },
  downloadFileFromGraph: async () => Buffer.from(""),
}))

import { getFilePermissions } from "../integrations/microsoft/utils"

beforeEach(() => {
  mockResponse = undefined
  mockError = null
})

afterEach(() => {
  mock.restore()
})

describe("getFilePermissions regression", () => {
  test("extracts emails from multiple identity shapes and deduplicates", async () => {
    mockResponse = {
      value: [
        { grantedToV2: { siteUser: { email: "siteuser@example.com" } } },
        { grantedToV2: { user: { email: "modern@example.com" } } },
        { grantedTo: { user: { userPrincipalName: "legacy@example.com" } } },
        { grantedToV2: { siteUser: { email: "modern@example.com" } } },
      ],
    }

    const result = await getFilePermissions({} as any, "file-1")

    expect(result).toEqual([
      "siteuser@example.com",
      "modern@example.com",
      "legacy@example.com",
    ])
  })

  test("skips link-only permissions that carry no identity", async () => {
    mockResponse = {
      value: [
        { link: { type: "view", scope: "anonymous" } },
        { grantedToV2: { user: { email: "editor@example.com" } } },
        { link: { type: "edit", scope: "organization" } },
      ],
    }

    const result = await getFilePermissions({} as any, "file-2")

    expect(result).toEqual(["editor@example.com"])
  })

  test("returns an empty list when there are no permissions", async () => {
    mockResponse = { value: [] }

    const result = await getFilePermissions({} as any, "file-3")

    expect(result).toEqual([])
  })

  test("returns an empty list when the API call fails", async () => {
    mockError = new Error("request failed")

    const result = await getFilePermissions({} as any, "file-4")

    expect(result).toEqual([])
  })
})
