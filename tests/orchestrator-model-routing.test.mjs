import assert from "node:assert/strict";
import { test } from "node:test";
import { runRoutedCodex, selectModel } from "../tools/orchestrator/src/model-routing.ts";

test("elige modelo y esfuerzo sin transformar GitHub en una tarea de agente", () => {
  assert.equal(selectModel("bounded", 0).effort, "low");
  assert.equal(selectModel("implementation", 0).effort, "medium");
  assert.equal(selectModel("implementation", 1, "localized").effort, "high");
  assert.equal(selectModel("implementation", 2, "repeatedWithoutEvidence").model, "gpt-6.2-astra");
  assert.equal(selectModel("protectedReview", 0, "localized").model, "gpt-6.2-astra");
  assert.deepEqual(selectModel("githubOperation", 0), { kind: "script" });
  assert.deepEqual(selectModel("githubOperation", 0, "dependency"), { kind: "blocked", reason: "dependency" });
  assert.deepEqual(selectModel("implementation", 1, "permission"), { kind: "blocked", reason: "permission" });
  assert.deepEqual(selectModel("implementation", 4, "crossLayer"), { kind: "blocked", reason: "attemptLimit" });
});

test("pasa la selección al adaptador sin ejecutar Codex en dry-run", async () => {
  const output = await runRoutedCodex({
    executable: "caspian-test-missing", cwd: process.cwd(), timeoutMs: 1000,
    prompt: "Revisá el diff sintético.",
  }, "protectedReview", 0, { dryRun: true });
  assert.equal(output.selection.model, "gpt-6.2-astra");
  assert.deepEqual(output.result, { status: "dry-run" });
});
