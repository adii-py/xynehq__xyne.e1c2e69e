import { getLogger } from "@/logger"
import { Subsystem } from "@/types"
import { boss as sharedBoss } from "./boss"
import { CHAT_MEMORY_INDEXING_QUEUE_NAME } from "./chat-memory-indexing"
import { EPISODIC_MEMORY_QUEUE_NAME } from "./episodic-memory-extraction"

const Logger = getLogger(Subsystem.Queue)

export const boss = new PgBoss({
  ...pgBossConfig,
  schema: "pgboss",
})
export const FileProcessingQueue = `file-processing`

/**
 * Initialize pg-boss for API server usage only
 * - Starts pg-boss connection
 * - Creates only the FileProcessingQueue
 * - Does NOT start any workers (workers run in sync-server.ts)
 */
export const initApiServerQueue = async () => {
  Logger.info("API Server Queue init - starting pg-boss")
  await boss.start()

  Logger.info("Creating FileProcessingQueue for API server")
  await boss.createQueue(FileProcessingQueue)

  Logger.info("Creating chat memory and episodic memory queues for API server")
  await sharedBoss.createQueue(CHAT_MEMORY_INDEXING_QUEUE_NAME)
  await sharedBoss.createQueue(EPISODIC_MEMORY_QUEUE_NAME)

  Logger.info("API Server Queue initialization complete - ready for boss.send()")
}

// Error handling
sharedBoss.on("error", (error) => {
  Logger.error(error, `API Server Queue error: ${error.message}`)
})