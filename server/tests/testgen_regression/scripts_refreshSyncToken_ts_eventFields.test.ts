import { describe, it, expect, mock } from "bun:test"
import { installTestgenHarnessMocks } from "./_testgenHarnessMocks"
installTestgenHarnessMocks()

describe("suite_bb68c5", () => {
  it("f2p_51229b", async () => {
    const mod = await import("@/scripts/refreshSyncToken");
    expect(mod.eventFields).toEqual("nextPageToken, nextSyncToken, items(id, status, htmlLink, created, updated, location, summary, description, creator(email, displayName), organizer(email, displayName), start, end, recurrence, attendees(email, displayName), conferenceData, attachments)");
  });
});
