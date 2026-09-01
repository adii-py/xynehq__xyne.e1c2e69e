import { describe, expect, test } from "bun:test"
import {
  getAllUsers,
  getAllConversations,
  getConversationUsers,
} from "@/integrations/slack"

describe("getAllUsers", () => {
  test("paginates through every member", async () => {
    const client: any = {
      users: {
        list: async (params: any) => {
          if (!params.cursor) {
            return {
              ok: true,
              members: [{ id: "U1", name: "a" }, { id: "U2", name: "b" }],
              response_metadata: { next_cursor: "p2" },
            }
          }
          return {
            ok: true,
            members: [{ id: "U3", name: "c" }],
            response_metadata: { next_cursor: undefined },
          }
        },
      },
    }

    const users = await getAllUsers(client)
    expect(users.map((u) => u.id)).toEqual(["U1", "U2", "U3"])
  })

  test("throws an error when Slack returns ok:false", async () => {
    const client: any = {
      users: {
        list: async () => ({ ok: false, error: "invalid_auth" }),
      },
    }

    expect(getAllUsers(client)).rejects.toThrow(
      "Error fetching users: invalid_auth",
    )
  })
})

describe("getAllConversations", () => {
  test("paginates through every channel", async () => {
    const client: any = {
      conversations: {
        list: async (params: any) => {
          if (!params.cursor) {
            return {
              ok: true,
              channels: [{ id: "C1" }, { id: "C2" }],
              response_metadata: { next_cursor: "p2" },
            }
          }
          return {
            ok: true,
            channels: [{ id: "C3" }],
            response_metadata: { next_cursor: undefined },
          }
        },
      },
    }

    const channels = await getAllConversations(
      client,
      true,
      new AbortController(),
      "user@example.com",
    )
    expect(channels.map((c) => c.id)).toEqual(["C1", "C2", "C3"])
  })
})

describe("getConversationUsers", () => {
  test("returns all members of a public channel", async () => {
    const client: any = {
      conversations: {
        members: async (params: any) => {
          if (!params.cursor) {
            return {
              ok: true,
              members: ["U1", "U2"],
              response_metadata: { next_cursor: "p2" },
            }
          }
          return {
            ok: true,
            members: ["U3"],
            response_metadata: { next_cursor: undefined },
          }
        },
      },
    }

    const members = await getConversationUsers(
      "U0",
      client,
      { id: "C1", is_im: false },
      "user@example.com",
    )
    expect(members).toEqual(["U1", "U2", "U3"])
  })
})
