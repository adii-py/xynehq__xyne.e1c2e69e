import { describe, expect, test, afterEach } from "bun:test"
import { exchangeKeycloakAuthorizationCode } from "@/auth/keycloak"
import { HTTPException } from "hono/http-exception"

const testConfig = {
  publicBaseUrl: "http://localhost:8082",
  internalBaseUrl: "http://localhost:8082",
  realm: "xyne-test",
  clientId: "xyne-web",
  clientSecret: "secret",
  workspaceExternalId: "workspace-123",
  logoutRedirectUrl: "/auth",
}

const originalFetch = globalThis.fetch

afterEach(() => {
  globalThis.fetch = originalFetch
})

const expectHttpExceptionStatus = async (
  promise: Promise<unknown>,
  status: HTTPException["status"],
) => {
  try {
    await promise
    throw new Error("Expected HTTPException to be thrown")
  } catch (error) {
    expect(error).toBeInstanceOf(HTTPException)
    expect((error as HTTPException).status).toBe(status)
  }
}

describe("exchangeKeycloakAuthorizationCode", () => {
  test("exchanges code for tokens via the token endpoint and returns them", async () => {
    let calls: { url: string; init?: RequestInit }[] = []
    globalThis.fetch = (async (input, init) => {
      calls.push({ url: String(input), init })
      return new Response(
        JSON.stringify({
          access_token: "access-token",
          id_token: "id-token",
          refresh_token: "refresh-token",
          expires_in: 300,
        }),
        { status: 200 },
      )
    }) as unknown as typeof fetch

    const result = await exchangeKeycloakAuthorizationCode(
      testConfig,
      "auth-code-1",
      "code-verifier-1",
      "http://localhost:3000/v1/auth/keycloak/callback",
    )

    expect(result.access_token).toBe("access-token")
    expect(result.id_token).toBe("id-token")
    expect(result.refresh_token).toBe("refresh-token")

    expect(calls.length).toBe(1)
    expect(calls[0].url).toBe(
      "http://localhost:8082/realms/xyne-test/protocol/openid-connect/token",
    )
    expect(calls[0].init?.method).toBe("POST")
    const body = new URLSearchParams(calls[0].init?.body as string)
    expect(body.get("grant_type")).toBe("authorization_code")
    expect(body.get("client_id")).toBe("xyne-web")
    expect(body.get("client_secret")).toBe("secret")
    expect(body.get("code")).toBe("auth-code-1")
    expect(body.get("code_verifier")).toBe("code-verifier-1")
    expect(body.get("redirect_uri")).toBe(
      "http://localhost:3000/v1/auth/keycloak/callback",
    )
  })

  test("rejects with 401 when the token endpoint returns an error", async () => {
    globalThis.fetch = (async () =>
      new Response("invalid_grant", {
        status: 401,
      })) as unknown as typeof fetch

    await expectHttpExceptionStatus(
      exchangeKeycloakAuthorizationCode(
        testConfig,
        "bad-code",
        "code-verifier",
        "http://localhost:3000/v1/auth/keycloak/callback",
      ),
      401,
    )
  })
})
