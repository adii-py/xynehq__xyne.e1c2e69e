import { describe, expect, test } from "bun:test"
import { runTurnEndPipeline } from "../api/chat/turn-lifecycle"
import type {
  AgentRunContext,
  CurrentTurnArtifacts,
  ToolExecutionRecord,
  ToolExecutionRecordWithResult,
} from "../api/chat/agent-schemas"
import type { TurnEndPipelineConfig } from "../api/chat/turn-lifecycle"

function makeOutput(
  toolName: string,
  status: "success" | "error" = "error",
): ToolExecutionRecordWithResult {
  return { toolName, arguments: {}, status }
}

function makeArtifacts(
  outputs: ToolExecutionRecordWithResult[],
  executionToolsCalled: number,
): CurrentTurnArtifacts {
  return {
    fragments: [],
    unrankedFragmentsByTool: new Map(),
    expectations: [],
    toolOutputs: outputs,
    images: [],
    executionToolsCalled,
    todoWriteCalled: false,
    turnStartedAt: 0,
  }
}

function failRecord(toolName: string, turn: number): ToolExecutionRecord {
  return {
    toolName,
    connectorId: null,
    agentName: "a",
    arguments: {},
    turnNumber: turn,
    startedAt: new Date(),
    durationMs: 1,
    estimatedCostUsd: 0,
    status: "error",
  }
}

function successRecord(toolName: string, turn: number): ToolExecutionRecord {
  return {
    toolName,
    connectorId: null,
    agentName: "a",
    arguments: {},
    turnNumber: turn,
    startedAt: new Date(),
    durationMs: 1,
    estimatedCostUsd: 0,
    status: "success",
  }
}

function baseContext(): Partial<AgentRunContext> {
  return {
    chat: { externalId: "test", metadata: {} },
    message: { text: "m", attachments: [], timestamp: "x" },
    user: { email: "e", workspaceId: "w", id: "u" },
    review: {
      lastReviewTurn: null,
      reviewFrequency: 50,
      lastReviewedFragmentIndex: 0,
      outstandingAnomalies: [],
      clarificationQuestions: [],
      lastReviewResult: null,
      lockedByFinalSynthesis: false,
      lockedAtTurn: null,
    },
    toolCallHistory: [],
    turnFragments: new Map(),
    seenDocuments: new Set(),
    allFragments: [],
    allImages: [],
    imagesByTurn: new Map(),
    recentImages: [],
    currentTurnArtifacts: {} as CurrentTurnArtifacts,
    turnCount: 0,
    totalLatency: 0,
    totalCost: 0,
    tokenUsage: { input: 0, output: 0 },
    availableAgents: [],
    usedAgents: [],
    enabledTools: new Set(),
    delegationEnabled: false,
    failedTools: new Map(),
    retryCount: 0,
    maxRetries: 0,
    decisions: [],
    finalSynthesis: {
      requested: false,
      completed: false,
      suppressAssistantStreaming: false,
      streamedText: "",
      ackReceived: false,
    },
    stopRequested: false,
    plan: null,
    currentSubTask: null,
    userContext: "",
    conversationHistoryMessages: [],
    clarifications: [],
    ambiguityResolved: true,
    documentMemory: new Map(),
    currentTurnDocumentMemory: new Map(),
    imageMemory: new Map(),
  } as unknown as Partial<AgentRunContext>
}

function makeConfig(turn: number, onReview: () => void): TurnEndPipelineConfig {
  return {
    turn,
    useAgenticFiltering: false,
    reviewFrequency: 50,
    minTurnNumber: 0,
    runReview: async () => {
      onReview()
      return { status: "ok", summary: "s", findings: [], turnNumber: turn }
    },
    handleReviewOutcome: async () => {},
    buildDefaultReview: () => ({ status: "ok", summary: "s", findings: [], turnNumber: turn }),
    buildReviewInput: () => ({
      focus: "turn_end",
      turnNumber: turn,
      toolCallHistory: [],
      plan: null,
      expectedResults: [],
    }),
    getExpectationsForTurn: () => [],
    rankFragments: async () => [],
    ingestFragments: () => {},
    flushExpectations: () => {},
    finalizeTurnImages: () => {},
    resetTurnArtifacts: () => {},
    clearAttachmentPhase: () => {},
  }
}


describe("review failure trigger conditions", () => {
  test("a single tool failure does not trigger review", async () => {
    const turn = 5
    const ctx = baseContext() as unknown as AgentRunContext
    ctx.currentTurnArtifacts = makeArtifacts([makeOutput("searchGlobal")], 1)
    ctx.toolCallHistory = [failRecord("searchGlobal", turn)]
    // Reviewed recently, so the time trigger is off: only failure/stagnation is at play.
    ctx.review!.lastReviewTurn = turn
    let reviews = 0
    const result = await runTurnEndPipeline(ctx, makeConfig(turn, () => { reviews++ }))
    expect(result.reviewExecuted).toBe(false)
    expect(reviews).toBe(0)
  })

  test("two failures from the same single tool do not trigger review", async () => {
    const turn = 5
    const ctx = baseContext() as unknown as AgentRunContext
    ctx.currentTurnArtifacts = makeArtifacts(
      [makeOutput("searchGlobal"), makeOutput("searchGlobal")],
      2,
    )
    ctx.toolCallHistory = [
      failRecord("searchGlobal", turn),
      failRecord("searchGlobal", turn),
    ]
    ctx.review!.lastReviewTurn = turn
    let reviews = 0
    const result = await runTurnEndPipeline(ctx, makeConfig(turn, () => { reviews++ }))
    expect(result.reviewExecuted).toBe(false)
    expect(reviews).toBe(0)
  })

  test("a single zero-ranked tool turn does not trigger a stagnation review", async () => {
    const turn = 5
    const ctx = baseContext() as unknown as AgentRunContext
    ctx.currentTurnArtifacts = makeArtifacts([makeOutput("searchGlobal", "success")], 1)
    ctx.toolCallHistory = [successRecord("searchGlobal", turn)]
    ctx.turnFragments = new Map([[turn, []]])
    ctx.review!.lastReviewTurn = turn
    let reviews = 0
    const result = await runTurnEndPipeline(ctx, makeConfig(turn, () => { reviews++ }))
    expect(result.reviewExecuted).toBe(false)
    expect(reviews).toBe(0)
  })
})

describe("review failure trigger thresholds", () => {
  test("two distinct failed tools in a turn trigger a review", async () => {
    const turn = 5
    const ctx = baseContext() as unknown as AgentRunContext
    ctx.currentTurnArtifacts = makeArtifacts(
      [makeOutput("searchGlobal"), makeOutput("fileReader")],
      2,
    )
    ctx.toolCallHistory = [
      failRecord("searchGlobal", turn),
      failRecord("fileReader", turn),
    ]
    ctx.review!.lastReviewTurn = turn
    let reviews = 0
    const result = await runTurnEndPipeline(ctx, makeConfig(turn, () => { reviews++ }))
    expect(result.reviewExecuted).toBe(true)
    expect(reviews).toBe(1)
  })

  test("three failures of the same tool in a turn trigger a review", async () => {
    const turn = 5
    const ctx = baseContext() as unknown as AgentRunContext
    ctx.currentTurnArtifacts = makeArtifacts(
      [makeOutput("searchGlobal"), makeOutput("searchGlobal"), makeOutput("searchGlobal")],
      3,
    )
    ctx.toolCallHistory = [
      failRecord("searchGlobal", turn),
      failRecord("searchGlobal", turn),
      failRecord("searchGlobal", turn),
    ]
    ctx.review!.lastReviewTurn = turn
    let reviews = 0
    const result = await runTurnEndPipeline(ctx, makeConfig(turn, () => { reviews++ }))
    expect(result.reviewExecuted).toBe(true)
    expect(reviews).toBe(1)
  })

  test("two consecutive zero-ranked tool turns trigger a stagnation review", async () => {
    const turn = 6
    const ctx = baseContext() as unknown as AgentRunContext
    ctx.currentTurnArtifacts = makeArtifacts([makeOutput("searchGlobal", "success")], 1)
    ctx.toolCallHistory = [
      successRecord("searchGlobal", 5),
      successRecord("searchGlobal", turn),
    ]
    ctx.turnFragments = new Map([[5, []], [turn, []]])
    ctx.review!.lastReviewTurn = turn
    let reviews = 0
    const result = await runTurnEndPipeline(ctx, makeConfig(turn, () => { reviews++ }))
    expect(result.reviewExecuted).toBe(true)
    expect(reviews).toBe(1)
  })
})
