import assert from "node:assert/strict";
import { test } from "node:test";
import { handleInterruption } from "../tools/orchestrator/src/scheduler/interruptions.ts";
import { openExecutionStore } from "../tools/orchestrator/src/state/executions.ts";

test("ejecuta un solo diagnóstico de lectura y conserva la lease si la parada no se verifica", async () => {
  const store = openExecutionStore(":memory:");
  try {
    let launches = 0;
    let assignedPath;
    const run = async (invocation) => {
      launches += 1;
      assert.equal(invocation.cwd, assignedPath);
      assert.equal(invocation.args[invocation.args.indexOf("--sandbox") + 1], "read-only");
      const prompt = invocation.args.at(-1);
      return { status: "exited", exitCode: 0, turn: {
        status: "completed", usage: { inputTokens: 2, cachedInputTokens: 0, outputTokens: 1 },
        message: prompt.includes('"issue":"6"') ? "cambio parcial" : JSON.stringify({
          decision: prompt.includes('"issue":"5"') ? "stop" : "retry",
          reason: prompt.includes('"issue":"7"') ? "missing-dependency" : "recoverable-timeout",
          evidence: "cambio parcial",
        }),
      } };
    };
    for (const [id, reason, expectedStatus] of [
      ["1", "terminated", "blocked"],
      ["2", "cancelled", "paused"],
      ["4", "terminated", "failed"],
      ["5", "terminated", "blocked"],
      ["6", "terminated", "blocked"],
      ["7", "terminated", "blocked"],
      ["3", "stop-unverified", "running"],
    ]) {
      const acquired = store.acquire({
        id, issueId: id, owner: "coordinator", worktree: process.cwd(),
        baseSha: "a".repeat(40), now: 1, expires: 30_000, paths: ["tools"],
      });
      assert.equal(acquired.kind, "acquired");
      assignedPath = acquired.attempt.worktree;
      const options = {
        store, attempt: acquired.attempt, interruption: { status: "interrupted", reason },
        executable: "synthetic", diagnosticTimeoutMs: 1000, allowDiagnostic: () => true,
        clock: () => 2, run,
        verifyRetry: (attempt, message) => attempt.id !== "1" && message.includes("cambio parcial"),
        worker: { timeoutMs: 1000, task: "Tarea sintética" },
      };
      if (reason === "terminated") {
        assert.deepEqual(await Promise.all([handleInterruption(options), handleInterruption(options)]), [true, false]);
      } else {
        assert.equal(await handleInterruption(options), true);
      }
      assert.equal(store.getAttempt(id).status, expectedStatus);
      if (reason === "stop-unverified") {
        assert.equal(store.getAttempt(id).ended, null);
        assert.match(store.getAttempt(id).error, /could not be verified/u);
      }
    }
    assert.equal(launches, 5);
    assert.deepEqual(store.getTimeoutDiagnostic("1"), {
      recorded: 2, message: '{"decision":"retry","reason":"recoverable-timeout","evidence":"cambio parcial"}',
    });
    assert.equal(store.getTimeoutDiagnostic("2"), undefined);
    assert.equal(store.reconcileStopped("3", 30_000, "Containment verified during recovery", null), true);
    assert.equal(store.getAttempt("3").status, "blocked");
  } finally {
    store.close();
  }
});
