import { describe, expect, test } from "bun:test"
import { Hono } from "hono"
import { zValidator } from "@hono/zod-validator"

process.env.ENCRYPTION_KEY ??= "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA="
process.env.SERVICE_ACCOUNT_ENCRYPTION_KEY ??= "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA="

const [{ AgenticRAG }, { messageSchema }] = await Promise.all([
  import("@/api/chat/pi-mono/agentic"),
  import("@/api/search"),
])

const JWT_PAYLOAD = "jwtPayload"

function buildAgenticApp(): Hono {
  const app = new Hono()
  app.use("*", async (c, next) => {
    c.set(JWT_PAYLOAD, { sub: "agent@example.com", workspaceId: "workspace-1" })
    await next()
  })
  app.post("/agentic", zValidator("query", messageSchema), AgenticRAG)
  return app
}

function requestAgentic(
  app: Hono,
  selectedModelConfig?: string,
  message = "Hello",
): Promise<Response> {
  const url = new URL("http://localhost/agentic")
  url.searchParams.set("message", message)
  if (selectedModelConfig !== undefined) {
    url.searchParams.set("selectedModelConfig", selectedModelConfig)
  }
  return app.request(url.toString(), { method: "POST" })
}

describe("AgenticRAG model resolution", () => {
  test("rejects a model label that cannot be resolved with a 400", async () => {
    const app = buildAgenticApp()
    const res = await requestAgentic(
      app,
      JSON.stringify({ model: "no-such-model-anywhere" }),
    )
    expect(res.status).toBe(400)
  })

  test("rejects a model id that is not in the Models enum with a 400", async () => {
    const app = buildAgenticApp()
    const res = await requestAgentic(
      app,
      JSON.stringify({ model: "some-unknown-model-id" }),
    )
    expect(res.status).toBe(400)
  })

  test("rejects malformed JSON model configuration with a 400", async () => {
    const app = buildAgenticApp()
    const res = await requestAgentic(app, "{ this is not valid json !!")
    expect(res.status).toBe(400)
  })
})
