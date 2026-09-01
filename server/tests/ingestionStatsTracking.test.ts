import { describe, expect, test, beforeEach } from "bun:test"
import {
  serviceAccountTracker,
  oAuthTracker,
  StatType,
  updateUserStats,
} from "@/integrations/google/tracking"

// Regression tests for the ingestion-stats tracking module. These verify the
// public stat-accumulation behavior (unchanged by the worker-message refactor).

describe("ingestion stats tracking", () => {
  beforeEach(() => {
    serviceAccountTracker.userStats = {}
    oAuthTracker.userStats = {}
  })

  test("updateUserStats increments Gmail count for both trackers", () => {
    updateUserStats("user@example.com", StatType.Gmail, 5)
    expect(
      serviceAccountTracker.userStats["user@example.com"].gmailCount,
    ).toBe(5)
    expect(oAuthTracker.userStats["user@example.com"].gmailCount).toBe(5)
  })

  test("updateUserStats increments Mail_Attachments count for both trackers", () => {
    updateUserStats("user@example.com", StatType.Mail_Attachments, 3)
    expect(
      serviceAccountTracker.userStats["user@example.com"].mailAttachmentCount,
    ).toBe(3)
    expect(
      oAuthTracker.userStats["user@example.com"].mailAttachmentCount,
    ).toBe(3)
  })

  test("updateUserStats accumulates across repeated calls per stat type", () => {
    updateUserStats("user@example.com", StatType.Gmail, 2)
    updateUserStats("user@example.com", StatType.Gmail, 3)
    const userStats = serviceAccountTracker.userStats["user@example.com"]
    expect(userStats.gmailCount).toBe(5)
    expect(userStats.mailAttachmentCount).toBe(0)
  })
})
