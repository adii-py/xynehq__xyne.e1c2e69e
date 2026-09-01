/**
 * Held-out behavioral tests for mail ingestion in-memory processing.
 *
 * The mail/file ingestion pipeline must process attachments from in-memory
 * buffers rather than materialising them to temporary files on disk. These
 * tests exercise the public extraction and Gmail attachment seams with buffer
 * inputs and mocked I/O.
 */
import { describe, expect, test } from "bun:test"
import JSZip from "jszip"
import { extractTextAndImagesWithChunksFromDocx } from "../docxChunks"
import { extractTextAndImagesWithChunksFromPptx } from "../pptChunks"
import { getGmailAttachmentChunks } from "../integrations/google/worker-utils"

/** Build a minimal, valid DOCX archive containing a single paragraph of text. */
async function buildDocxBuffer(text: string): Promise<Uint8Array> {
  const zip = new JSZip()
  zip.file(
    "[Content_Types].xml",
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
<Default Extension="xml" ContentType="application/xml"/>
<Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>
</Types>`,
  )
  zip.file(
    "_rels/.rels",
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>
</Relationships>`,
  )
  zip.file(
    "word/document.xml",
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
<w:body><w:p><w:r><w:t>${text}</w:t></w:r></w:p></w:body></w:document>`,
  )
  return new Uint8Array(await zip.generateAsync({ type: "nodebuffer" }))
}

/** Build a minimal, valid PPTX archive with a single text slide. */
async function buildPptxBuffer(text: string): Promise<Uint8Array> {
  const zip = new JSZip()
  zip.file(
    "[Content_Types].xml",
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
<Default Extension="xml" ContentType="application/xml"/>
<Override PartName="/ppt/slides/slide1.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slide+xml"/>
<Override PartName="/ppt/presentation.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.presentation.main+xml"/>
</Types>`,
  )
  zip.file(
    "_rels/.rels",
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="ppt/presentation.xml"/>
</Relationships>`,
  )
  zip.file(
    "ppt/presentation.xml",
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<p:presentation xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main">
<p:sldIdLst><p:sldId id="256" r:id="rId1"/></p:sldIdLst>
<p:sldSz cx="9144000" cy="6858000"/>
</p:presentation>`,
  )
  zip.file(
    "ppt/_rels/presentation.xml.rels",
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slide" Target="slides/slide1.xml"/>
</Relationships>`,
  )
  zip.file(
    "ppt/slides/slide1.xml",
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<p:sld xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main">
<p:cSld><p:spTree>
<p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr>
<p:grpSpPr/>
<p:sp><p:nvSpPr><p:cNvPr id="2" name="TextBox"/><p:cNvSpPr txBox="1"/><p:nvPr/></p:nvSpPr>
<p:spPr/>
<p:txBody><a:bodyPr/><a:lstStyle/><a:p><a:r><a:rPr lang="en-US"/><a:t>${text}</a:t></a:r></a:p></p:txBody></p:sp>
</p:spTree></p:cSld></p:sld>`,
  )
  return new Uint8Array(await zip.generateAsync({ type: "nodebuffer" }))
}

const GMAIL_CTX = {
  messageId: "msg-123",
  attachmentId: "att-456",
  filename: "report.txt",
  size: { value: 1024 },
  mimeType: "text/plain",
}

describe("mail ingestion in-memory processing", () => {
  test("docx attachment is extracted from an in-memory buffer", async () => {
    const buffer = await buildDocxBuffer("Quarterly Mail Digest Report")
    const result = await extractTextAndImagesWithChunksFromDocx(
      buffer,
      "docx-buffer-1",
      false,
    )
    const joined = result.text_chunks.join(" ")
    expect(joined).toContain("Quarterly Mail Digest Report")
    expect(result.text_chunks.length).toBeGreaterThan(0)
  })

  test("pptx attachment is extracted from an in-memory buffer", async () => {
    const buffer = await buildPptxBuffer("Team Standup Meeting Notes")
    const result = await extractTextAndImagesWithChunksFromPptx(
      buffer,
      "pptx-buffer-1",
      false,
    )
    const joined = result.text_chunks.join(" ")
    expect(joined).toContain("Team Standup Meeting Notes")
    expect(result.text_chunks.length).toBeGreaterThan(0)
  })

  test("gmail attachment with no data is reported as null instead of an empty list", async () => {
    const gmailStub = {
      users: {
        messages: {
          attachments: {
            get: async () => ({ data: {} }),
          },
        },
      },
    }
    const result = await getGmailAttachmentChunks(
      gmailStub as any,
      GMAIL_CTX,
      {} as any,
    )
    expect(result).toBeNull()
  })
})
