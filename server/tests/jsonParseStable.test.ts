import { jsonParseLLMOutput } from "@/ai/provider"
import { describe, expect, test } from "bun:test"

describe("jsonParseLLMOutput stable single-line and extraction behavior", () => {
  test("single-line JSON object parses correctly", () => {
    expect(jsonParseLLMOutput('{"answer": "hello"}')).toEqual({
      answer: "hello",
    })
  })

  test("JSON inside a fenced code block is extracted", () => {
    expect(jsonParseLLMOutput('```json\n{"name": "x"}\n```')).toEqual({
      name: "x",
    })
  })

  test("text surrounding the JSON object is stripped", () => {
    expect(jsonParseLLMOutput('Here is the result {"a": 1}')).toEqual({ a: 1 })
  })

  test("empty or whitespace-only input returns an empty string", () => {
    expect(jsonParseLLMOutput("")).toBe("")
    expect(jsonParseLLMOutput("   ")).toBe("")
  })
})
