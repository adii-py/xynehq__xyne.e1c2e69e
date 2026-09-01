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

describe("sendMailHelper failure handling", () => {
  beforeEach(() => {
    sendEmailMock.mockReset()
  })

  test("returns 503 when the email service is not configured", async () => {
    // Service has no credentials configured -> sendEmail resolves false
    sendEmailMock.mockImplementation(() => Promise.resolve(false))

    const app = buildApp()
    const res = await postEmail(app, { email: "recipient@example.com" })

    expect(res.status).toBe(503)
    const json = (await res.json()) as { message: string }
    expect(json.message).toBe("Email service not configured or failed")
  })

  test("returns 503 when the underlying delivery attempt fails", async () => {
    // SES send rejected -> sendEmail catches internally and returns false
    sendEmailMock.mockImplementation(() => Promise.resolve(false))

    const app = buildApp()
    const res = await postEmail(app, {
      email: "recipient@example.com",
      subject: "Custom subject",
      body: "Custom body",
    })

    expect(res.status).toBe(503)
    const json = (await res.json()) as { message: string }
    expect(json.message).toBe("Email service not configured or failed")
  })
})
