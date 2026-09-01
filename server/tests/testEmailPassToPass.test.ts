import { describe, expect, test, mock, beforeEach } from "bun:test"
import type { Hono } from "hono"

const sendEmailMock = mock(() => Promise.resolve(true))

mock.module("@/services/emailService", () => ({
  emailService: { sendEmail: sendEmailMock },
}))
mock.module("@/logger", () => ({
  getLogger: () => ({ info: mock(() => {}), debug: mock(() => {}), error: mock(() => {}) }),
}))

const { sendMailHelper } = await import("@/api/testEmail")
import { Hono } from "hono"

const buildApp = (): Hono => {
  const app = new Hono()
  app.post("/email/send", sendMailHelper)
  return app
}

const postEmail = (app: Hono, body: unknown) =>
  app.request("/email/send", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  })

describe("sendMailHelper stable behavior", () => {
  beforeEach(() => {
    sendEmailMock.mockReset()
  })

  test("returns 200 with a success message when the email was sent", async () => {
    sendEmailMock.mockImplementation(() => Promise.resolve(true))

    const app = buildApp()
    const res = await postEmail(app, { email: "recipient@example.com" })

    expect(res.status).toBe(200)
    const json = (await res.json()) as { message: string }
    expect(json.message).toBe("Test email sent successfully")
  })

  test("returns 400 when the email address is missing", async () => {
    sendEmailMock.mockImplementation(() => Promise.resolve(true))

    const app = buildApp()
    const res = await postEmail(app, { subject: "No recipient" })

    expect(res.status).toBe(400)
    const json = (await res.json()) as { error: string }
    expect(json.error).toBe("Email is required")
    expect(sendEmailMock).not.toHaveBeenCalled()
  })

  test("returns 500 when reading the request body throws", async () => {
    const app = buildApp()

    // Malformed JSON body causes c.req.json() to throw -> caught -> 500
    const res = await app.request("/email/send", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: "not-json{{",
    })

    expect(res.status).toBe(500)
    const json = (await res.json()) as { error: string }
    expect(json.error).toBe("Failed to send email")
  })
})
