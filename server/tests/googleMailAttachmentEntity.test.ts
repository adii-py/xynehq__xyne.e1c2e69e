import { describe, expect, test } from "bun:test"
import { getMailAttachmentEntity } from "@/integrations/google/worker-utils"
import { MailAttachmentEntity } from "@xyne/vespa-ts/types"

describe("getMailAttachmentEntity (google) default branch", () => {
  test("unknown MIME types resolve to NotValid (not Text)", () => {
    // application/zip is not a supported mail attachment type; it must not
    // be treated as an editable text attachment.
    expect(getMailAttachmentEntity("application/zip")).toBe(
      MailAttachmentEntity.NotValid,
    )
    expect(getMailAttachmentEntity("application/x-unknown-thing")).toBe(
      MailAttachmentEntity.NotValid,
    )
  })

  test("image and empty MIME types resolve to NotValid", () => {
    // Edge: binary image data and empty/missing MIME type both fall through
    // to the default branch and must be rejected, not parsed as text.
    expect(getMailAttachmentEntity("image/png")).toBe(MailAttachmentEntity.NotValid)
    expect(getMailAttachmentEntity("")).toBe(MailAttachmentEntity.NotValid)
  })
})
