import { describe, it, expect, mock } from "bun:test"
import { installTestgenHarnessMocks } from "./_testgenHarnessMocks"
installTestgenHarnessMocks()

describe("suite_837dc7", () => {
  it("f2p_ced226", async () => {
    const mod = await import("@/integrations/dataSource/errors");
    const result = await mod.createFileValidationError({"id": 1, "name": "test", "size": {}});
    expect(result).toMatchObject({"name": "FileValidationError", "message": "Invalid file: missing size information", "code": "FILE_VALIDATION_ERROR", "userMessage": "Invalid file: missing size information"});
    expect(result.name).toEqual("FileValidationError");
  });
});
