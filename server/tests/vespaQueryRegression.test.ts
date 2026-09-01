import { Apps, DriveEntity } from "@/search/types"
import {
  HybridDefaultProfile,
  HybridDefaultProfileInFiles,
  SearchModes,
} from "@/search/vespa"
import { expect, test, describe } from "bun:test"

describe("HybridDefaultProfile stable query semantics", () => {
  test("full timestamp range emits both lower and upper bounds", () => {
    const result = HybridDefaultProfile(
      5,
      Apps.GoogleWorkspace,
      DriveEntity.PDF,
      SearchModes.NativeRank,
      { from: 1000, to: 2000 },
    )
    expect(result.yql).toContain("updatedAt >= 1000 and updatedAt <= 2000")
    expect(result.yql).toContain("timestamp >= 1000 and timestamp <= 2000")
    expect(result.yql).toContain("app contains @app")
    expect(result.yql).toContain("entity contains @entity")
  })

  test("HybridDefaultProfileInFiles filters on provided doc ids", () => {
    const result = HybridDefaultProfileInFiles(
      5,
      SearchModes.NativeRank,
      ["file-1", "file-2"],
    )
    expect(result.yql).toContain("docId contains 'file-1'")
    expect(result.yql).toContain("docId contains 'file-2'")
    expect(result.yql).toContain("permissions contains @email")
  })

  test("excluded ids and mail label exclusion are emitted", () => {
    const result = HybridDefaultProfile(
      5,
      null,
      null,
      SearchModes.NativeRank,
      null,
      ["id1", "id2"],
      ["SPAM", "TRASH"],
    )
    expect(result.yql).toContain(
      "!(docId contains 'id1' or docId contains 'id2')",
    )
    expect(result.yql).toContain(
      "!(labels contains 'SPAM' or labels contains 'TRASH')",
    )
  })

  test("no timestamp range omits all timestamp conditions", () => {
    const result = HybridDefaultProfile(5, Apps.Gmail, null)
    expect(result.yql).not.toContain("updatedAt")
    expect(result.yql).not.toContain("timestamp")
    expect(result.yql).not.toContain("startTime")
    expect(result.yql).toContain("app contains @app")
  })
})
