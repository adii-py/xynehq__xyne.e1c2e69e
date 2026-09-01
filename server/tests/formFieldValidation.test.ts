import { describe, expect, test } from "bun:test"
import {
  validateFormField,
  validateFormData,
} from "@/api/workflowFileHandler"
import type { FormValidationSchema } from "@/api/workflowFileHandler"

describe("validateFormField - stable form field validation behavior", () => {
  test("enforces required fields", () => {
    const required = validateFormField("name", "", { type: "text", required: true })
    expect(required.isValid).toBe(false)
    expect(required.error).toContain("required")

    const filled = validateFormField("name", "Ada", { type: "text", required: true })
    expect(filled.isValid).toBe(true)
  })

  test("validates email format", () => {
    const bad = validateFormField("email", "not-an-email", { type: "email" })
    expect(bad.isValid).toBe(false)
    expect(bad.error).toContain("valid email")

    const good = validateFormField("email", "ada@example.com", { type: "email" })
    expect(good.isValid).toBe(true)
  })

  test("restricts dropdown values to configured options", () => {
    const config = { type: "dropdown" as const, options: [{ label: "A", value: "a" }, { label: "B", value: "b" }] }
    expect(validateFormField("pick", "a", config).isValid).toBe(true)
    expect(validateFormField("pick", "c", config).isValid).toBe(false)
  })

  test("validates multiple fields together via validateFormData", () => {
    const schema: FormValidationSchema = {
      title: { type: "text", required: true },
      email: { type: "email", required: true },
    }
    const result = validateFormData({ title: "", email: "bad" }, schema)
    expect(result.isValid).toBe(false)
    expect(result.errors.length).toBeGreaterThanOrEqual(2)

    const ok = validateFormData({ title: "Hello", email: "x@y.com" }, schema)
    expect(ok.isValid).toBe(true)
    expect(ok.errors).toHaveLength(0)
  })
})
