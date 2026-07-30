import { describe, it, expect, mock } from "bun:test"
import { installTestgenHarnessMocks } from "./_testgenHarnessMocks"
installTestgenHarnessMocks()

describe("auth/keycloak.ts::getAuthProvidersConfig", () => {
  it("getAuthProvidersConfig case 0", async () => {
    const mod = await import("@/auth/keycloak");
    const result = mod.getAuthProvidersConfig([], {"a": {"b": {"c": "[depth]"}}});
    expect(result).toMatchObject({"googleWebEnabled": false, "keycloakWebEnabled": false});
    expect(result.googleWebEnabled).toBe(false);
  });
});
