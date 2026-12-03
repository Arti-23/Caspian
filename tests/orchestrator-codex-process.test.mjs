import assert from "node:assert/strict";
import { test } from "node:test";
import { runCodexProcess } from "../tools/orchestrator/src/adapters/codex-process.ts";

function invocation(program, overrides = {}) {
  return { executable: process.execPath, args: ["-e", program], cwd: process.cwd(), timeoutMs: 2000, ...overrides };
}

test("dry-run omite el proceso incluso cuando el ejecutable no existe", async () => {
  const result = await runCodexProcess(invocation("", { executable: "caspian-nonexistent-fixture" }), { dryRun: true });
  assert.deepEqual(result, { status: "dry-run" });
});

test("lee JSONL de un proceso local y conserva su código de salida", async () => {
  const program = 'console.log(JSON.stringify({type:"turn.completed",usage:{input_tokens:3,cached_input_tokens:2,output_tokens:1}}))';
  const result = await runCodexProcess(invocation(program), { dryRun: false });
  assert.deepEqual(result, {
    status: "exited",
    exitCode: 0,
    turn: { status: "completed", usage: { inputTokens: 3, cachedInputTokens: 2, outputTokens: 1 } },
  });

  assert.deepEqual(await runCodexProcess(invocation("process.exit(7)"), { dryRun: false }), {
    status: "exited", exitCode: 7, turn: { status: "failed" },
  });
});

test("termina un proceso al vencer el timeout y permite cancelar", async () => {
  const program = "setInterval(() => {}, 10000)";
  const timed = await runCodexProcess(invocation(program, { timeoutMs: 100 }), { dryRun: false });
  assert.deepEqual(timed, { status: "interrupted", reason: "terminated" });

  const controller = new AbortController();
  const running = runCodexProcess(invocation(program, { signal: controller.signal }), { dryRun: false });
  controller.abort();
  assert.deepEqual(await running, { status: "interrupted", reason: "cancelled" });
});
