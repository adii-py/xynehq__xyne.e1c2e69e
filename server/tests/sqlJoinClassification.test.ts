process.env.ENCRYPTION_KEY ??= "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA="
process.env.SERVICE_ACCOUNT_ENCRYPTION_KEY ??= "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA="

import { describe, expect, test } from "bun:test";
import { SQLValidator } from "@/lib/sqlValidator";

describe("SQLValidator join classification", () => {
  test("rejects a query with a JOIN when joins are disallowed", () => {
    const v = new SQLValidator({ allowedViewName: "myview", allowJoins: false });
    const r = v.validateSQL(
      "SELECT * FROM myview a JOIN myview b ON a.id = b.id",
    );
    expect(r.isValid).toBe(false);
    expect(r.error).toContain("Joins");
  });

  test("accepts a single-table query when joins are disallowed", () => {
    const v = new SQLValidator({ allowedViewName: "myview", allowJoins: false });
    const r = v.validateSQL("SELECT id, name FROM myview WHERE id > 5");
    expect(r.isValid).toBe(true);
  });
});
