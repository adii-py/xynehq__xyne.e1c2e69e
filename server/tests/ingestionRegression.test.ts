process.env.ENCRYPTION_KEY ??= "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA="
process.env.SERVICE_ACCOUNT_ENCRYPTION_KEY ??= "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA="

import { describe, expect, test } from "bun:test";
import {
  createIngestion,
  getActiveIngestionForUser,
  hasActiveIngestion,
  updateIngestionStatus,
} from "@/db/ingestion";

const baseRecord: any = {
  id: 5,
  userId: 10,
  connectorId: 20,
  workspaceId: 30,
  status: "in_progress",
  metadata: {},
  errorMessage: null,
  startedAt: null,
  completedAt: null,
  createdAt: new Date("2025-01-01T00:00:00.000Z"),
  updatedAt: new Date("2025-01-01T00:00:00.000Z"),
};

function makeTrx(opts: { insertReturn?: any; updateReturn?: any; selectReturn?: any } = {}) {
  const trx = {
    insert(): any {
      return {
        values() {
          return {
            returning: async () => [opts.insertReturn ?? { ...baseRecord, id: 99 }],
          };
        },
      };
    },
    update(): any {
      return {
        set() {
          return {
            where() {
              return { returning: async () => [opts.updateReturn ?? { ...baseRecord }] };
            },
          };
        },
      };
    },
    select(): any {
      const rows = opts.selectReturn ?? [];
      return {
        from() {
          return {
            where() {
              const arr: any = rows;
              arr.limit = async () => rows;
              return arr;
            },
          };
        },
      };
    },
  };
  return trx as any;
}

describe("createIngestion", () => {
  test("creates a record and returns it with generated id and requested status", async () => {
    const trx = makeTrx({ insertReturn: { ...baseRecord, id: 42, status: "pending" } });
    const created = await createIngestion(trx, {
      userId: 10,
      connectorId: 20,
      workspaceId: 30,
      status: "pending",
      metadata: {},
    });
    expect(created.id).toBe(42);
    expect(created.status).toBe("pending");
  });
});

describe("getActiveIngestionForUser", () => {
  test("returns the active ingestion when one exists", async () => {
    const trx = makeTrx({ selectReturn: [{ ...baseRecord, id: 7 }] });
    const found = await getActiveIngestionForUser(trx, 10, 20);
    expect(found).not.toBeNull();
    expect(found?.id).toBe(7);
  });

  test("returns null when no active ingestion exists", async () => {
    const trx = makeTrx({ selectReturn: [] });
    const found = await getActiveIngestionForUser(trx, 10, 20);
    expect(found).toBeNull();
  });
});

describe("hasActiveIngestion", () => {
  test("returns false when the count is zero", async () => {
    const trx = makeTrx({ selectReturn: [{ count: 0 }] });
    expect(await hasActiveIngestion(trx, 10, 20)).toBe(false);
  });

  test("returns true when the count is greater than zero", async () => {
    const trx = makeTrx({ selectReturn: [{ count: 3 }] });
    expect(await hasActiveIngestion(trx, 10, 20)).toBe(true);
  });
});

describe("updateIngestionStatus", () => {
  test("updates status to completed and returns the record", async () => {
    const trx = makeTrx({
      updateReturn: { ...baseRecord, status: "completed", completedAt: new Date("2025-01-02T00:00:00.000Z") },
    });
    const updated = await updateIngestionStatus(trx, 5, "completed");
    expect(updated.status).toBe("completed");
    expect(updated.completedAt).toBeDefined();
  });

  test("stores an error message for a failed ingestion", async () => {
    const trx = makeTrx({
      updateReturn: { ...baseRecord, status: "failed", errorMessage: "boom" },
    });
    const updated = await updateIngestionStatus(trx, 5, "failed", "boom");
    expect(updated.status).toBe("failed");
    expect(updated.errorMessage).toBe("boom");
  });
});
