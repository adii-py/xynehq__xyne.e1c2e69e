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

  test("bundles edge-case subsystem inputs without throwing", () => {
    // Test various edge case strings as subsystem identifiers
    const edgeCases = [
      "",                    // empty
      "nonexistent_subsystem_xyz", // non-existent
      "unicode_测试_🚀",      // unicode
      "a".repeat(1000),      // very long
      "special!@#$%^&*()",   // special chars
      "null\x00undefined",   // null byte injection attempt
    ]

    for (const subsys of edgeCases) {
      // Should not throw regardless of input
      const logger = getLogger(subsys as any)
      expect(logger).toBeDefined()
      expect(typeof logger.info).toBe("function")
      expect(typeof logger.error).toBe("function")
    }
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

  test("handles numeric and boolean subsystem inputs gracefully", () => {
    // Edge cases: non-string inputs cast as any
    const loggerNum = getLogger(12345 as any)
    const loggerBool = getLogger(true as any)
    const loggerNull = getLogger(null as any)
    const loggerUndef = getLogger(undefined as any)
    const loggerArr = getLogger([1, 2, 3] as any)
    const loggerObj = getLogger({ foo: "bar" } as any)

    expect(loggerNum).toBeDefined()
    expect(loggerBool).toBeDefined()
    expect(loggerNull).toBeDefined()
    expect(loggerUndef).toBeDefined()
    expect(loggerArr).toBeDefined()
    expect(loggerObj).toBeDefined()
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

  test("respects LOG_LEVEL=debug in development mode", () => {
    // Set LOG_LEVEL to debug explicitly
    process.env.LOG_LEVEL = "debug"
    process.env.NODE_ENV = "development"
    
    const logger = getLogger("DEBUG_TEST" as any)
    
    // In fixed code: logger.level should be "debug"
    // In buggy code: level property is missing from constructor, uses pino default ("info")
    expect(logger.level).toBe("debug")
  })

  test("respects LOG_LEVEL=trace for verbose logging", () => {
    process.env.LOG_LEVEL = "trace"
    process.env.NODE_ENV = "development"
    
    const logger = getLogger("TRACE_TEST" as any)
    
    // Fixed code respects LOG_LEVEL=trace
    // Buggy code uses default level
    expect(logger.level).toBe("trace")
  })

  test("falls back to debug when LOG_LEVEL is invalid", () => {
    process.env.LOG_LEVEL = "invalid_level_xyz"
    process.env.NODE_ENV = "development"
    
    const logger = getLogger("INVALID_LEVEL_TEST" as any)
    
    // Fixed code: resolveLogLevel falls back to "debug"
    // Buggy code: uses pino default (typically "info")
    expect(logger.level).toBe("debug")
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
