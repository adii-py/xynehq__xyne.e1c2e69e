import { describe, it, expect, mock } from "bun:test"
import { installTestgenHarnessMocks } from "./_testgenHarnessMocks"
installTestgenHarnessMocks()

describe("services/webhookAuthService.ts::WebhookAuthService.validateBearerAuth", () => {
  it("WebhookAuthService_validateBearerAuth throw case 0", async () => {
    const mod = await import("@/services/webhookAuthService");
    await expect(async () => { await inst.validateBearerAuth([], {"authentication": "none", "selectedCredential": "test", "headers": {}}); }).toThrow();
  });
});
