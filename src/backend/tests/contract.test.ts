import { existsSync } from "node:fs";
import { resolve } from "node:path";
import SwaggerParser from "@apidevtools/swagger-parser";
import { describe, expect, it } from "vitest";

/**
 * Checks the implementation surface against api/openapi.yaml.
 * Path: OPENAPI_PATH env var, else <repo root>/api/openapi.yaml (repo layout), else <package>/reference/openapi-v0.4.0.yaml.
 */
const candidates = [process.env.OPENAPI_PATH, resolve(__dirname, "../../../api/openapi.yaml"), resolve(__dirname, "../../../reference/openapi-v0.4.0.yaml")];
const specPath = candidates.find((p): p is string => !!p && existsSync(p));

describe.skipIf(!specPath)("OpenAPI contract", () => {
  it("is a valid OpenAPI 3.1 document", async () => {
    const api = (await SwaggerParser.validate(specPath!)) as { openapi: string };
    expect(api.openapi).toBe("3.1.0");
  });
  it("exposes the operations the UI relies on", async () => {
    const api = (await SwaggerParser.dereference(specPath!)) as { paths: Record<string, Record<string, { operationId?: string }>> };
    const ids = Object.values(api.paths).flatMap((p) => Object.values(p).map((o) => o?.operationId)).filter(Boolean);
    expect(ids).toEqual(expect.arrayContaining(["listSubscriptions", "createSubscription", "getSubscription", "updateSubscription", "deleteSubscription", "getDashboardSummary"]));
  });
});
