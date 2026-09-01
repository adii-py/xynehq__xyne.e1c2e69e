import { jsonParseLLMOutput } from "@/ai/provider"
import { describe, expect, test } from "bun:test"

describe("jsonParseLLMOutput multi-line output handling", () => {
  test("multi-line string value parses to object instead of empty object", () => {
    const input = `{
      "answer": "First line
Second line"
    }`
    expect(jsonParseLLMOutput(input)).toEqual({
      answer: "First line Second line",
    })
  })

  test("multi-line value spanning several lines is preserved", () => {
    const input = `{
      "answer": "alpha
beta
gamma"
    }`
    expect(jsonParseLLMOutput(input)).toEqual({ answer: "alpha beta gamma" })
  })

  test("multi-line value alongside another key keeps all keys", () => {
    const input = `{
  "answer": "multi
line output",
  "sources": ["s1"]
}`
    expect(jsonParseLLMOutput(input)).toEqual({
      answer: "multi line output",
      sources: ["s1"],
    })
  })
})
