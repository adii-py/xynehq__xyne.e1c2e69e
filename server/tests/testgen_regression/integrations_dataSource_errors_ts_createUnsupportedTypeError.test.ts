import { describe, it, expect, mock } from "bun:test"
import { installTestgenHarnessMocks } from "./_testgenHarnessMocks"
installTestgenHarnessMocks()

describe("suite_6b5665", () => {
  it("f2p_7c79c8", async () => {
    const mod = await import("@/integrations/dataSource/errors");
    const result = await mod.createUnsupportedTypeError("OTHER", []);
    expect(result).toMatchObject({"name": "UnsupportedFileTypeError", "message": "Unsupported file type: OTHER", "code": "FILE_VALIDATION_ERROR", "userMessage": "File type not supported. Supported types: "});
    expect(result.name).toEqual("UnsupportedFileTypeError");
  });
});
