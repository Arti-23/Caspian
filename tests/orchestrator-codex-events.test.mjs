import assert from "node:assert/strict";
import { test } from "node:test";
import { readCodexTurn } from "../tools/orchestrator/src/adapters/codex-events.ts";

const completed = JSON.stringify({
  type: "turn.completed",
  usage: {
    input_tokens: 18077,
    cached_input_tokens: 13952,
    cache_write_input_tokens: 0,
    output_tokens: 12,
    reasoning_output_tokens: 0,
  },
});

test("conserva los contadores del turno sin sumar tokens en caché dos veces", () => {
  const stdout = ['{"type":"thread.started"}', '{"type":"turn.started"}', completed].join("\r\n");

  assert.deepEqual(readCodexTurn(stdout, 0), {
    status: "completed",
    usage: { inputTokens: 18077, cachedInputTokens: 13952, outputTokens: 12 },
  });
});

test("requiere un único turno completo con contadores válidos", () => {
  for (const stdout of [
    "",
    completed.slice(0, -1),
    completed + "\n" + completed,
    '{"type":"turn.completed","usage":{"input_tokens":1,"cached_input_tokens":2,"output_tokens":0}}',
    '{"type":"turn.completed","usage":{"input_tokens":1,"output_tokens":0}}',
  ]) {
    assert.deepEqual(readCodexTurn(stdout, 0), { status: "unmeasured" });
  }
});

test("conserva el mensaje final del agente cuando el turno termina correctamente", () => {
  const stdout = [
    '{"type":"item.completed","item":{"type":"agent_message","text":"Mensaje transitorio"}}',
    '{"type":"item.completed","item":{"type":"agent_message","text":"Informe final"}}',
    completed,
  ].join("\n");
  assert.equal(readCodexTurn(stdout, 0).message, "Informe final");
  assert.equal(readCodexTurn(stdout, 1).message, undefined);
});

test("un error de ejecución impide confirmar el uso aunque exista un evento de éxito", () => {
  assert.deepEqual(readCodexTurn(completed, 1), { status: "failed" });
  assert.deepEqual(readCodexTurn(completed, null), { status: "failed" });
  assert.deepEqual(readCodexTurn(completed + '\n{"type":"turn.failed"}', 0), { status: "failed" });
});
