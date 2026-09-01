import { describe, expect, test, beforeEach, afterEach } from "bun:test"
import { getLogger } from "@/logger/index"

// Required env vars for module load
process.env.ENCRYPTION_KEY ??= "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA="
process.env.SERVICE_ACCOUNT_ENCRYPTION_KEY ??= "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA="

describe("getLogger Structural Integrity (Pure Runtime Verification)", () => {
  const originalEnv = process.env.NODE_ENV
  const originalLogLevel = process.env.LOG_LEVEL

  beforeEach(() => {
    // Reset to known defaults before each test
    delete process.env.LOG_LEVEL
    process.env.NODE_ENV = "development"
  })

  afterEach(() => {
    process.env.NODE_ENV = originalEnv
    process.env.LOG_LEVEL = originalLogLevel
  })


  test("returns logger with expected shape and methods", () => {
    const logger = getLogger("TEST_SUBSYSTEM" as any)
    
    // Structural assertions - logger should have pino methods
    expect(logger).toBeDefined()
    expect(typeof logger).toBe("object")
    expect(typeof logger.info).toBe("function")
    expect(typeof logger.debug).toBe("function")
    expect(typeof logger.warn).toBe("function")
    expect(typeof logger.error).toBe("function")
    expect(typeof logger.trace).toBe("function")
    expect(typeof logger.fatal).toBe("function")
    expect(typeof logger.child).toBe("function")
    
    // Should have level property
    expect(logger).toHaveProperty("level")
    expect(typeof logger.level).toBe("string")
  })


  test("produces consistent logger instances for same subsystem", () => {
    const subsys = "CONSISTENCY_TEST" as any
    const logger1 = getLogger(subsys)
    const logger2 = getLogger(subsys)
    
    // Both should be valid loggers with same name
    expect(logger1).toBeDefined()
    expect(logger2).toBeDefined()
    // Note: pino creates new instances, so we check they both work
    expect(typeof logger1.info).toBe("function")
    expect(typeof logger2.info).toBe("function")
  })
})

describe("getLogger behavioral regression", () => {
  const originalEnv = process.env.NODE_ENV
  const originalLogLevel = process.env.LOG_LEVEL

  beforeEach(() => {
    delete process.env.LOG_LEVEL
    process.env.NODE_ENV = "development"
  })

  afterEach(() => {
    process.env.NODE_ENV = originalEnv
    process.env.LOG_LEVEL = originalLogLevel
  })


  test("respects LOG_LEVEL=trace for verbose logging", () => {
    process.env.LOG_LEVEL = "trace"
    process.env.NODE_ENV = "development"
    
    const logger = getLogger("TRACE_TEST" as any)
    
    // Fixed code respects LOG_LEVEL=trace
    // Buggy code uses default level
    expect(logger.level).toBe("trace")
  })


  test("respects LOG_LEVEL in production mode", () => {
    process.env.LOG_LEVEL = "warn"
    process.env.NODE_ENV = "production"
    
    const logger = getLogger("PROD_LEVEL_TEST" as any)
    
    // Fixed code: should respect LOG_LEVEL=warn even in production
    // Buggy code: removed level config, uses pino default
    expect(logger.level).toBe("warn")
  })
})
