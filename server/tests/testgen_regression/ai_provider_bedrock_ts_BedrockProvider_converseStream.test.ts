import { describe, it, expect, mock } from "bun:test"
import { installTestgenHarnessMocks, aiProviderClientMock, drainAsyncIterable } from "./_testgenHarnessMocks"
installTestgenHarnessMocks()

describe("ai/provider/bedrock.ts::BedrockProvider.converseStream", () => {
  it("BedrockProvider_converseStream case 0", async () => {
    const mod = await import("@/ai/provider/bedrock");
    const inst = new mod.BedrockProvider(aiProviderClientMock());
    const result = await drainAsyncIterable(inst.converseStream([{"role": "user", "content": "test message"}], {"model": "gpt-4o-mini", "temperature": 0.2, "maxTokens": 1024}));
    expect(result).toMatchObject({"__kind": "AsyncIterable", "chunkCount": 0, "completed": true});
    expect(result.__kind).toEqual("AsyncIterable");
  });
});
