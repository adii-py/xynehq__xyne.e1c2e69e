import { describe, expect, test } from "bun:test"

process.env.ENCRYPTION_KEY ??= "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA="
process.env.SERVICE_ACCOUNT_ENCRYPTION_KEY ??= "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA="

const { searchToCitation } = await import("@/api/chat/utils")

describe("knowledge base citation mapping (stable)", () => {
  test("maps a KB file citation title, url and entity", () => {
    const citation = searchToCitation({
      fields: {
        sddocname: "kb_items",
        docId: "clf-1",
        clId: "cl-1",
        fileName: "getting-started.md",
        entity: "file",
        itemId: "item-1",
      },
    } as any)

    expect(citation.docId).toBe("clf-1")
    expect(citation.title).toBe("getting-started.md")
    expect(citation.url).toBe("/cl/cl-1")
    expect(citation.entity).toBe("file")
  })

  test("maps a KB file citation with its item and collection ids", () => {
    const citation = searchToCitation({
      fields: {
        sddocname: "kb_items",
        docId: "clf-42",
        clId: "cl-7",
        fileName: "readme.md",
        entity: "file",
        itemId: "item-9",
      },
    } as any)

    expect(citation.clId).toBe("cl-7")
    expect(citation.itemId).toBe("item-9")
    expect(citation.url).toBe("/cl/cl-7")
  })

  test("maps a non-KB file document to its external url", () => {
    const citation = searchToCitation({
      fields: {
        sddocname: "file",
        docId: "file-1",
        title: "Report.pdf",
        url: "https://drive.example.com/report.pdf",
        app: "drive",
        entity: "file",
      },
    } as any)

    expect(citation.title).toBe("Report.pdf")
    expect(citation.url).toBe("https://drive.example.com/report.pdf")
    expect(citation.app).toBe("drive")
  })

  test("maps a mail document including threadId", () => {
    const citation = searchToCitation({
      fields: {
        sddocname: "mail",
        docId: "mail-1",
        subject: "Weekly Update",
        app: "gmail",
        entity: "email",
        threadId: "thread-9",
      },
    } as any)

    expect(citation.title).toBe("Weekly Update")
    expect(citation.threadId).toBe("thread-9")
  })
})
