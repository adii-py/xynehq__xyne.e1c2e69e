import { describe, expect, test, beforeEach, afterEach } from "bun:test"
import { SignJWT } from "jose"
import { validateAppleToken } from "@/utils/apple-auth"

const PUBLIC_JWK = {
  e: "AQAB",
  kty: "RSA",
  n: "ykfc565aLGK-wRYwZoLIB-QOfMmW1WkGDJNp9hIr2LSU1FTD8IIJKQO_L6Hh37y7G_ZxbLcxNJ_BQs9rBIbjYI6seDdQT9rzNXM7Q6I9I8VMlj4sc8tHfxoQaZ1MXDfPULmOrL5tCrXoM1Znrqt1Uzi9GZ6eQUcCBJeRQ5xTpAu-fGVc1sdzWY5u0LlmTpONkWlr23caKFHbx1I-lIMHuwh-OPA3sUwGE7cP-DIoXZjUDrafThO15_R5FPGebKVHylmuG0IwRdY_ef0AZKTYbXgFQ8XSZ8v1Fmyr3Rf0MetXuxfQlQLXj_vZunSFwhYkazGob7IRjJ0A0d0ncmX7fw",
  kid: "apple-key-1",
  use: "sig",
  alg: "RS256",
}

const PRIVATE_JWK = {
  d: "PB4Wf764Kwff5HfpQ5Yrx_iV-61YCC4R76viKpFk-Z9VujNFFpY3DbsA17G3dSzcuSdJt4NMevTd1bLaffpu2lQc2w-pbUpHzQNlwiiWHir1o5Nv16w7IAHJjfIDb0bg9P9o8VsZAj1k-Nj9sJJhqK2sudAD_aeSaHX5ZMwxqYeSYQdarI71WVagpiPVkC1yy7f8O3A4U4H-4wCz_jpINNRV8t7ZNIVwW3hnCabw7r5t0d2eoeMYORIBZlX2xQlFmfvimY6W_WnO1KzLllTXki8-t_ZIgbaoVRSh5p2ghrVGym9i6vH2a8bWMpfh6vMracoU-bFUMC6RrEyGxJieOQ",
  dp: "lhKzRMk7FAUP4uQDlF9A0SGgVs55uModZv4CBNWYmuSmfpjwFmO2M1bMFYPX_t1psxPLNNe8ikfYOxPjQnuc0Pbth14oJ5VdTeAcwmZxgRSmrYLvdZP42MhBTTmWnsbAuAGgCrrjbsDaDYS17ulisuF6ecNAuJUBy2umo9kV5Pc",
  dq: "wjV6n3M4quwscaBD_f9Z-J_YLEFC12J6qahfHuxJ44IBkqZS345p6P3FCS6o01iOB08Rhow-pNL9DN219vIxUUXfoGQpBw5KWJd5AAQz32vs67Gi7VFW3IcEqEBszRSgRU1pf2YE0VrQ5ZD7s9w63adU8P3rVda_wrViDaD4p3k",
  e: "AQAB",
  kty: "RSA",
  n: "ykfc565aLGK-wRYwZoLIB-QOfMmW1WkGDJNp9hIr2LSU1FTD8IIJKQO_L6Hh37y7G_ZxbLcxNJ_BQs9rBIbjYI6seDdQT9rzNXM7Q6I9I8VMlj4sc8tHfxoQaZ1MXDfPULmOrL5tCrXoM1Znrqt1Uzi9GZ6eQUcCBJeRQ5xTpAu-fGVc1sdzWY5u0LlmTpONkWlr23caKFHbx1I-lIMHuwh-OPA3sUwGE7cP-DIoXZjUDrafThO15_R5FPGebKVHylmuG0IwRdY_ef0AZKTYbXgFQ8XSZ8v1Fmyr3Rf0MetXuxfQlQLXj_vZunSFwhYkazGob7IRjJ0A0d0ncmX7fw",
  p: "9OXQ_giUOWU-O39bIu4qcV04rVLWhHh2q_0gD9telEm4xK7gyxXV_K3P2abIFRhl8Q4owvi_maFocxIFvUDhReFa9RdsM-weIg-OtKgT_KXo7QirPl6MBgzGU_fxHKLMKYzXZ3FBBbt7H2_PEXE2VImkujFdsgb9GjbR2lnz_bc",
  q: "03NzatAmcGj2BHOevD4ts9Y0faOp8HcXomnGa4nbAbR65ab90VVMxKPD_pHX631Nli6OhkHd53NASrG11tcb0QbN6ei5peSxexoXICUaQrYjzM4PUJdJuZZIyFH8K5Lba3V3dQKmiShBbfgNZFlTBaUBcXGNR2dbzpFyZZmFcHk",
  qi: "GbG7G7-Qj2TDFqin2ipeBRNa0SG3bcPXd0Bz4-S512ha_Q38r9PPGjhqVlVB1kJhEqLirm9pXnAACxNwdm0D3olMnUA68Ow92bpoC_tYy8nKYKOtz7PqV4Ba2s9fU22lFTQHs6IuUhIIwutuEl18t4Jse7MceDH2ylQypJZEyUY",
}

let originalFetch: typeof fetch

beforeEach(() => {
  originalFetch = globalThis.fetch
  globalThis.fetch = (async () =>
    new Response(JSON.stringify({ keys: [PUBLIC_JWK] }), {
      status: 200,
      headers: { "content-type": "application/json" },
    })) as typeof fetch
})

afterEach(() => {
  globalThis.fetch = originalFetch
})

async function signAppleToken(payload: Record<string, unknown>) {
  const now = Math.floor(Date.now() / 1000)
  return new SignJWT(payload)
    .setProtectedHeader({ alg: "RS256", kid: "apple-key-1" })
    .setIssuedAt(now - 30)
    .setIssuer("https://appleid.apple.com")
    .setAudience("com.example.app")
    .setExpirationTime(now + 60)
    .sign(PRIVATE_JWK)
}

describe("validateAppleToken - valid identity tokens", () => {
  test("returns claims for a valid, unexpired identity token", async () => {
    const token = await signAppleToken({
      sub: "apple-user-1",
      email: "user@example.com",
      email_verified: true,
    })

    const claims = await validateAppleToken(token, "com.example.app")

    expect(claims.sub).toBe("apple-user-1")
    expect(claims.email).toBe("user@example.com")
    expect(claims.email_verified).toBe(true)
    expect(claims.iss).toBe("https://appleid.apple.com")
    expect(claims.aud).toBe("com.example.app")
  })

  test("accepts a valid token whose optional email claim is absent", async () => {
    const token = await signAppleToken({
      sub: "apple-user-2",
    })

    const claims = await validateAppleToken(token, "com.example.app")

    expect(claims.sub).toBe("apple-user-2")
    expect(claims.email).toBeUndefined()
  })
})
