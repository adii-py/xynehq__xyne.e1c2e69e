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
  status: "success" | "error" = "success",
): ToolExecutionRecordWithResult {
  return { toolName, arguments: {}, status }
}

function makeArtifacts(
  outputs: ToolExecutionRecordWithResult[],
  executionToolsCalled: number,
  todoWriteCalled = false,
): CurrentTurnArtifacts {
  return {
    fragments: [],
    unrankedFragmentsByTool: new Map(),
    expectations: [],
    toolOutputs: outputs,
    images: [],
    executionToolsCalled,
    todoWriteCalled,
    turnStartedAt: 0,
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

function makeConfig(turn: number, onReview: () => void, reviewFrequency = 50): TurnEndPipelineConfig {
  return {
    turn,
    useAgenticFiltering: false,
    reviewFrequency,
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

describe("turn lifecycle stable behavior", () => {
  test("a plan-only turn (only toDoWrite) is skipped entirely", async () => {
    const turn = 5
    const ctx = baseContext() as unknown as AgentRunContext
    ctx.currentTurnArtifacts = makeArtifacts([], 0, true)
    let reviews = 0
    const result = await runTurnEndPipeline(ctx, makeConfig(turn, () => { reviews++ }))
    expect(result.wasNoOpTurn).toBe(true)
    expect(result.reviewExecuted).toBe(false)
    expect(reviews).toBe(0)
  })

  test("a reasoning-only turn (no tools) does not trigger a review", async () => {
    const turn = 5
    const ctx = baseContext() as unknown as AgentRunContext
    ctx.currentTurnArtifacts = makeArtifacts([], 0, false)
    ctx.review!.lastReviewTurn = turn
    let reviews = 0
    const result = await runTurnEndPipeline(ctx, makeConfig(turn, () => { reviews++ }))
    expect(result.reviewExecuted).toBe(false)
    expect(reviews).toBe(0)
  })

  test("the time-based trigger still fires when the review frequency is reached", async () => {
    const turn = 10
    const ctx = baseContext() as unknown as AgentRunContext
    ctx.currentTurnArtifacts = makeArtifacts([makeOutput("searchGlobal", "success")], 1)
    ctx.toolCallHistory = [successRecord("searchGlobal", turn)]
    ctx.turnFragments = new Map([[turn, [{ id: "f1", text: "t" }]]])
    // Reviewed at turn 5, frequency 5 => turn 10 is exactly due.
    ctx.review!.lastReviewTurn = 5
    let reviews = 0
    const result = await runTurnEndPipeline(ctx, makeConfig(turn, () => { reviews++ }, 5))
    expect(result.reviewExecuted).toBe(true)
    expect(reviews).toBe(1)
  })
})
