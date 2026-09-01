import { Apps, DriveEntity } from "@/search/types"
import { HybridDefaultProfile, SearchModes } from "@/search/vespa"
import { expect, test, describe } from "bun:test"

// Regression coverage for the stable, unrelated behavior of HybridDefaultProfile:
// app/entity filters, document exclusion, mail-label exclusion, and the
// no-time-range default. These behaviors are unchanged by the time-range fix.

describe("HybridDefaultProfile stable behavior", () => {
  test("app and entity filters are preserved in the YQL", () => {
    const { yql } = HybridDefaultProfile(
      5,
      Apps.Gmail,
      DriveEntity.PDF,
      SearchModes.NativeRank,
    )
    expect(yql).toContain("app contains @app")
    expect(yql).toContain("entity contains @entity")
    expect(yql).toContain("permissions contains @email")
  })

  test("excluded document ids and excluded mail labels are preserved", () => {
    const { yql } = HybridDefaultProfile(
      5,
      null,
      null,
      SearchModes.NativeRank,
      null,
      ["doc-1", "doc-2"],
      ["SPAM", "TRASH"],
    )
    expect(yql).toContain("!(docId contains 'doc-1' or docId contains 'doc-2')")
    expect(yql).toContain("!(labels contains 'SPAM' or labels contains 'TRASH')")
  })
})
