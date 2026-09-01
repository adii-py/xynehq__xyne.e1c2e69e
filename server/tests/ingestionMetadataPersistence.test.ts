process.env.ENCRYPTION_KEY ??= "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA="
process.env.SERVICE_ACCOUNT_ENCRYPTION_KEY ??= "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA="

import { describe, expect, test } from "bun:test";
import { updateIngestionMetadata } from "@/db/ingestion";

function makeTrx(seed: any) {
  const calls: any[] = [];
  const trx = {
    update(table: any) {
      const call: any = { kind: "update" };
      calls.push(call);
      return {
        set(values: any) {
          call.values = values;
          return {
            where() {
              return {
                returning: async () => [{ ...seed, ...values }],
              };
            },
          };
        },
      };
    },
  };
  return { trx: trx as any, calls };
}

const seed = {
  id: 7,
  userId: 1,
  connectorId: 2,
  workspaceId: 3,
  status: "in_progress",
  metadata: {},
};

describe("updateIngestionMetadata", () => {
  test("persists metadata with zero, negative, and ordinary numeric values", async () => {
    const { trx, calls } = makeTrx(seed);
    const metadata = { progress: 0, processedMessages: -4, totalMessages: 250 };
    const result = await updateIngestionMetadata(trx, 7, metadata);
    expect(result).not.toBeUndefined();
    expect(result.metadata).toEqual(metadata);
    expect(calls).toHaveLength(1);
  });

  test("persists metadata with boolean and empty-string boundary values and stamps updatedAt", async () => {
    const { trx } = makeTrx({ ...seed, status: "paused" });
    const metadata = { retryable: false, phase: "", retryCount: 0 };
    const result = await updateIngestionMetadata(trx, 7, metadata);
    expect(result).toBeDefined();
    expect(result.metadata).toEqual(metadata);
    expect(result.updatedAt).toBeDefined();
  });
});
