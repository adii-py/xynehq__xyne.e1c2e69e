import { describe, it, expect, mock } from "bun:test"
import { installTestgenHarnessMocks, drainAsyncIterable } from "./_testgenHarnessMocks"
installTestgenHarnessMocks()

describe("suite_ef7640", () => {
  it("f2p_53ea9a", async () => {
    const mod = await import("@/api/chat/utils");
    const result = await drainAsyncIterable(mod.checkAndYieldCitationsForAgent("OTHER", new Set([0, 1]), [{"id": "frag-1", "content": "fragment content", "source": "agent", "score": 1}], 0));
    expect(result).toMatchObject({"__kind": "AsyncIterable", "chunkCount": 0, "completed": true});
    expect(result.__kind).toEqual("AsyncIterable");
  });
});
