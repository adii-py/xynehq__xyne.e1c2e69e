import { describe, it, expect, mock } from "bun:test"
import { installTestgenHarnessMocks } from "./_testgenHarnessMocks"
installTestgenHarnessMocks()

describe("suite_f8b441", () => {
  it("f2p_a05d4a", async () => {
    const mod = await import("@/integrations/slack/formatters");
    const result = mod.createSharedResultBlocks("OTHER", "a", "a", "a", "a", "a");
    expect(result).toMatchObject([{"type": "section", "text": {"type": "mrkdwn", "text": "*a*\na"}}, {"type": "section", "text": {"type": "mrkdwn", "text": "Shared by <@OTHER> in response to: \"a\""}}, {"type": "context", "elements": [{"type": "mrkdwn", "text": "a"}]}, {"type": "divider"}, {"type": "section", "text": {"type": "mrkdwn", "text": "<a|View original document> \ud83d\udd17"}}]);
    expect(result[0].type).toEqual("section");
  });
});
