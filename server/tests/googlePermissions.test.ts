import { describe, expect, test, mock } from "bun:test"

// Isolate heavyweight integration modules so the google integration can be
// imported in a unit-test environment without a live postgres or server.
const encKey = "AI5IRhqW02+6jQE9KmnB2ArbnfeyHCFeh0KEiwMjPZ0="
process.env.ENCRYPTION_KEY = encKey
process.env.SERVICE_ACCOUNT_ENCRYPTION_KEY = encKey

mock.module("@/server", () => ({ wsConnections: new Map() }))
mock.module("@/db/client", () => ({ db: {} }))

const { toPermissionsList } = await import("@/integrations/google/utils")

describe("Google drive permission normalization", () => {
  test("defaults to the owner when no permissions are present", () => {
    expect(toPermissionsList(undefined, "owner@example.com")).toEqual([
      "owner@example.com",
    ])
    expect(toPermissionsList([], "owner@example.com")).toEqual([
      "owner@example.com",
    ])
  })

  test("maps user and group permissions to emails and collapses domain permissions", () => {
    const perms = [
      { type: "user", emailAddress: "alice@example.com" },
      { type: "group", emailAddress: "team@example.com" },
      { type: "domain", emailAddress: "example.com" },
      { type: "anyone" }, // non-user/group/domain entries are dropped
      { type: "user" }, // user without email is dropped
    ]
    expect(toPermissionsList(perms, "owner@example.com")).toEqual([
      "alice@example.com",
      "team@example.com",
      "domain",
    ])
  })

  test("preserves owner when a permission has no email address for domain linking", () => {
    const perms = [{ type: "domain", emailAddress: "corp.com" }]
    expect(toPermissionsList(perms, "owner@example.com")).toEqual(["domain"])
  })
})
