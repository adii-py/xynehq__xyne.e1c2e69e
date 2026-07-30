import { describe, it, expect, mock } from "bun:test"
import { installTestgenHarnessMocks, drainAsyncIterable } from "./_testgenHarnessMocks"
installTestgenHarnessMocks()

describe("api/chat/pi-mono/tools/tool-utils.ts::checkAndYieldCitationsForAgent", () => {
  it("checkAndYieldCitationsForAgent case 0", async () => {
    const mod = await import("@/api/chat/pi-mono/tools/tool-utils");
    const result = await drainAsyncIterable(mod.checkAndYieldCitationsForAgent("OTHER", new Set([0, 1]), [{"id": "frag-1", "content": "fragment content", "source": "agent", "score": 1}], null, "", null));
    expect(result).toMatchObject({"__kind": "AsyncIterable", "chunkCount": 0, "completed": true});
    expect(result.__kind).toEqual("AsyncIterable");
  });
});
