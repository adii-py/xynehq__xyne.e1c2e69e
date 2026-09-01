import { describe, expect, test } from "bun:test"
import { chunkByOCR } from "../lib/chunkByOCR"

/**
 * PDF table RAG behavior: table blocks found in OCR output should be
 * converted into readable text content (cells/values) rather than being
 * emitted as raw HTML table markup. This keeps table information usable
 * for retrieval.
 */

const tableHtml =
  "<table><tr><td>Name</td><td>Age</td></tr><tr><td>Alice</td><td>30</td></tr></table>"

describe("PDF table chunking", () => {
  test("table block content strips HTML markup and keeps cell values", async () => {
    const result = await chunkByOCR(
      "pdf-table-simple",
      {
        "1": [
          {
            block_label: "table",
            block_content: tableHtml,
            block_bbox: [0, 0, 0, 0],
          },
        ],
      },
      {},
      {},
    )

    expect(result.chunks).toHaveLength(1)
    const chunk = result.chunks[0]
    // No raw HTML table markup survives into the chunked text.
    expect(chunk).not.toContain("<table>")
    expect(chunk).not.toContain("<td>")
    expect(chunk).not.toContain("</tr>")
    // The semantic cell values are preserved for retrieval.
    expect(chunk).toContain("Name")
    expect(chunk).toContain("Age")
    expect(chunk).toContain("Alice")
    expect(chunk).toContain("30")
  })

  test("larger table with multiple rows keeps all cell content", async () => {
    const bigTable =
      "<table>" +
      "<tr><th>Product</th><th>Qty</th><th>Price</th></tr>" +
      "<tr><td>Apple</td><td>3</td><td>1.5</td></tr>" +
      "<tr><td>Banana</td><td>5</td><td>0.9</td></tr>" +
      "<tr><td>Cherry</td><td>2</td><td>2.1</td></tr>" +
      "</table>"

    const result = await chunkByOCR(
      "pdf-table-large",
      {
        "1": [
          {
            block_label: "table",
            block_content: bigTable,
            block_bbox: [0, 0, 0, 0],
          },
        ],
      },
      {},
      {},
    )

    expect(result.chunks).toHaveLength(1)
    const chunk = result.chunks[0]
    expect(chunk).not.toContain("<th>")
    expect(chunk).not.toContain("<td>")
    for (const value of ["Product", "Qty", "Price", "Apple", "Banana", "Cherry"]) {
      expect(chunk).toContain(value)
    }
  })
})
