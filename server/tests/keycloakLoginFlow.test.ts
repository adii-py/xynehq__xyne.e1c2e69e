import { describe, expect, test, afterEach } from "bun:test"
import {
  buildKeycloakAuthorizationUrl,
  createKeycloakLoginAttempt,
} from "@/auth/keycloak"

const originalFetch = globalThis.fetch

afterEach(() => {
  globalThis.fetch = originalFetch
})

const testConfig = {
  publicBaseUrl: "http://localhost:8082",
  internalBaseUrl: "http://localhost:8082",
  realm: "xyne-flow",
  clientId: "xyne-web",
  clientSecret: "secret",
  workspaceExternalId: "workspace-123",
  logoutRedirectUrl: "/auth",
}

describe("buildKeycloakAuthorizationUrl", () => {
  test("builds an auth url carrying PKCE and OIDC parameters", async () => {
    globalThis.fetch = (async () =>
      new Response(
        JSON.stringify({
          authorization_endpoint:
            "http://localhost:8082/realms/xyne-flow/protocol/openid-connect/auth",
        }),
        { status: 200 },
      )) as unknown as typeof fetch

    const attempt = createKeycloakLoginAttempt()
    const authUrl = await buildKeycloakAuthorizationUrl(
      testConfig,
      "http://localhost:3000/v1/auth/keycloak/callback",
      attempt,
    )

    const url = new URL(authUrl)
    expect(url.pathname).toBe(
      "/realms/xyne-flow/protocol/openid-connect/auth",
    )
    expect(url.searchParams.get("client_id")).toBe("xyne-web")
    expect(url.searchParams.get("redirect_uri")).toBe(
      "http://localhost:3000/v1/auth/keycloak/callback",
    )
    expect(url.searchParams.get("response_type")).toBe("code")
    expect(url.searchParams.get("scope")).toBe("openid email profile")
    expect(url.searchParams.get("state")).toBe(attempt.attemptId)
    expect(url.searchParams.get("nonce")).toBe(attempt.nonce)
    expect(url.searchParams.get("code_challenge")).toBe(attempt.codeChallenge)
    expect(url.searchParams.get("code_challenge_method")).toBe("S256")
  })

  test("falls back to a default authorization endpoint when discovery omits it", async () => {
    globalThis.fetch = (async () =>
      new Response(JSON.stringify({ issuer: "http://localhost:8082" }), {
        status: 200,
      })) as unknown as typeof fetch

    const attempt = createKeycloakLoginAttempt()
    const authUrl = await buildKeycloakAuthorizationUrl(
      testConfig,
      "http://localhost:3000/v1/auth/keycloak/callback",
      attempt,
    )

    const url = new URL(authUrl)
    expect(url.pathname).toBe(
      "/realms/xyne-flow/protocol/openid-connect/auth",
    )
    expect(url.searchParams.get("code_challenge_method")).toBe("S256")
    expect(url.searchParams.get("response_type")).toBe("code")
  })
})
