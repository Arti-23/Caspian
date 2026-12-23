import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { test } from "node:test";
import { DatabaseSync } from "node:sqlite";
import { openExecutionStore } from "../tools/orchestrator/src/state/executions.ts";

function lease(overrides = {}) {
  return {
    id: "attempt-1", issueId: "AUTO-02", owner: "coordinator-1",
    worktree: process.cwd(), baseSha: "base", now: 100, expires: 200, paths: ["apps/web"],
    ...overrides,
  };
}

test("un ticket editado libera el intento si no queda un agente o check activo", () => {
  const store = openExecutionStore(":memory:");
  const owner = "coordinator-1";
  try {
    assert.equal(store.acquire(lease()).kind, "acquired");
    assert.equal(store.blockChangedTicket("attempt-1", owner, 110), false);
    assert.equal(store.advance("attempt-1", owner, 120, "reviewing", { headSha: "candidate" }), true);
    assert.equal(store.blockChangedTicket("attempt-1", owner, 201), true);
    assert.equal(store.getAttempt("attempt-1").headSha, "candidate");
    assert.equal(store.getAttempt("attempt-1").status, "blocked");
    const next = lease({ id: "attempt-2", issueId: "AUTO-03", now: 202, expires: 300 });
    assert.equal(store.acquire(next).kind, "acquired");
    assert.equal(store.advance(next.id, owner, 220, "reviewing", { headSha: "candidate" }), true);
    assert.equal(store.claimReview(next.id, owner, "candidate", 225, 255), true);
    assert.equal(store.blockChangedTicket(next.id, owner, 301), false);
  } finally {
    store.close();
  }
});

test("diferir antes del lanzamiento conserva evidencia sin consumir intentos", () => {
  const store = openExecutionStore(":memory:");
  try {
    for (let ordinal = 0; ordinal < 5; ordinal++) {
      const id = "deferred-" + ordinal;
      const reserved = store.acquire(lease({ id }));
      assert.equal(reserved.kind, "acquired");
      assert.equal(reserved.attempt.number, 1);
      assert.equal(store.deferUnlaunched(id, "another-owner", 110), false);
      assert.equal(store.deferUnlaunched(id, reserved.attempt.owner, 110), true);
      assert.throws(() => store.acquire(lease({ id })), /cannot be reused/u);
    }
    assert.equal(store.report(100, 120).deferred.length, 5);
    const acquired = store.acquire(lease());
    assert.equal(acquired.kind, "acquired");
    assert.equal(acquired.attempt.number, 1);
    assert.equal(store.claimLaunch(acquired.attempt.id, acquired.attempt.owner, 111, 150), true);
    assert.equal(store.deferUnlaunched(acquired.attempt.id, acquired.attempt.owner, 112), false);
    assert.equal(store.getAttempt(acquired.attempt.id).status, "running");
  } finally {
    store.close();
  }
});

test("una lease persiste tras reiniciar y no se reasigna hasta confirmar la parada", async () => {
  const directory = await mkdtemp(join(tmpdir(), "caspian-state-"));
  const path = join(directory, "state.sqlite");
  try {
    const storeUrl = new URL("../tools/orchestrator/src/state/executions.ts", import.meta.url).href;
    const child = [
      "const { openExecutionStore } = await import(process.argv[1])",
      "const db = openExecutionStore(process.argv[2])",
      "process.exit(db.acquire(JSON.parse(process.argv[3])).kind === 'acquired' ? 0 : 1)",
    ].join("; ");
    execFileSync(process.execPath, ["--input-type=module", "-e", child, storeUrl, path, JSON.stringify(lease())]);
    const store = openExecutionStore(path);
    const another = openExecutionStore(path);
    try {
      assert.equal(store.acquire(lease()).kind, "existing");
      assert.throws(() => store.acquire(lease({ owner: "coordinator-2" })), /different lease/u);
      assert.equal(another.renew("attempt-1", "coordinator-2", 150, 250), false);
      assert.equal(store.renew("attempt-1", "coordinator-1", 150, 250), true);
      const retry = lease({ id: "attempt-2", owner: "coordinator-2", now: 250, expires: 350 });
      assert.equal(another.acquire(retry).kind, "busy");
      assert.equal(another.acquire({ ...retry, issueId: "OTHER", worktree: retry.worktree + sep + "." }).kind, "busy");
      assert.deepEqual(store.expired(249), []);
      assert.equal(store.expired(250)[0].id, "attempt-1");
      assert.equal(store.finish("attempt-1", "coordinator-1", 250, "failed"), false);
      assert.equal(store.reconcileStopped("attempt-1", 250, "Proceso sintético terminado"), false);
      assert.equal(another.acquire(retry).kind, "busy");
      assert.equal(store.reconcileStopped("attempt-1", 250, "Proceso sintético terminado", null), true);
      assert.equal(another.reconcileStopped("attempt-1", 250, "Proceso sintético terminado", null), false);
      assert.equal(another.acquire(retry).attempt.number, 2);
      assert.equal(store.acquire(retry).kind, "existing");
    } finally {
      another.close();
      store.close();
    }
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});

test("recupera una integración comprobada y registra cada evento de uso una sola vez", () => {
  const store = openExecutionStore(":memory:");
  try {
    assert.equal(store.acquire(lease()).kind, "acquired");
    assert.equal(store.finish("attempt-1", "coordinator-1", 120, "merged"), false);
    assert.equal(store.advance("attempt-1", "coordinator-1", 120, "reviewing", { review: "pass" }), false);
    assert.equal(store.finish("attempt-1", "coordinator-1", 120, "failed", { review: "pass" }), false);
    assert.equal(store.advance("attempt-1", "coordinator-1", 120, "reviewing", { headSha: "synthetic-head", review: "pass" }), true);
    assert.equal(store.advance("attempt-1", "coordinator-1", 130, "checks", {
      headSha: "synthetic-head", checks: { outcome: "passed", detail: "lint: exit 0" },
    }), true);
    assert.equal(store.advance("attempt-1", "coordinator-1", 131, "checks", { headSha: "wrong-head" }), false);
    assert.equal(store.finish("attempt-1", "coordinator-1", 132, "merged", { headSha: "wrong-head" }), false);
    const observed = { inputTokens: 13, cachedInputTokens: 10, outputTokens: 4 };
    assert.equal(store.recordUsage("attempt-1", "turn-1", "implementer", 140, observed), true);
    assert.equal(store.recordUsage("attempt-1", "turn-1", "implementer", 140, observed), false);
    assert.equal(store.recordUsage("attempt-1", "turn-2", "reviewer", 150, null), true);
    assert.equal(store.reconcileStopped("attempt-1", 200, "Proceso sintético terminado"), false);
    assert.equal(store.reconcileStopped("attempt-1", 200, "Proceso sintético terminado", "wrong-head"), false);
    assert.equal(store.reconcileStopped("attempt-1", 200, "Proceso sintético terminado", "synthetic-head"), true);
    assert.equal(store.getAttempt("attempt-1").status, "merged");
    assert.equal(store.acquire(lease({ id: "attempt-2", now: 200, expires: 300 })).kind, "settled");
    const report = store.report(100, 201);
    assert.equal(report.attempts.length, 1);
    assert.deepEqual(report.usage.map(row => ({ ...row })), [
      { role: "implementer", unmeasured: 0, inputTokens: 13, cachedInputTokens: 10, outputTokens: 4 },
      { role: "reviewer", unmeasured: 1, inputTokens: null, cachedInputTokens: null, outputTokens: null },
    ]);
    assert.deepEqual(store.report(0, 100), { attempts: [], usage: [], deferred: [] });
  } finally { store.close(); }
});

test("aplica la capacidad y el límite de intentos al confirmar leases", async () => {
  const directory = await mkdtemp(join(tmpdir(), "caspian-worktrees-"));
  const first = join(directory, "first");
  const second = join(directory, "second");
  const store = openExecutionStore(":memory:");
  try {
    const git = (args, cwd = directory) => execFileSync("git", args, { cwd, stdio: "pipe" });
    git(["init", "--quiet"]);
    git(["-c", "user.name=Caspian", "-c", "user.email=test@example.invalid", "commit", "--allow-empty", "--quiet", "-m", "Synthetic"]);
    git(["worktree", "add", "--quiet", "--detach", first]);
    git(["worktree", "add", "--quiet", "--detach", second]);
    assert.equal(store.acquire(lease()).kind, "acquired");
    const other = lease({ id: "other-1", issueId: "OTHER", worktree: first, paths: ["docs"] });
    assert.equal(store.acquire({ ...other, worktree: join(process.cwd(), "tests") }).kind, "busy");
    assert.equal(store.acquire(other).kind, "acquired");
    const third = lease({ id: "third-1", issueId: "THIRD", worktree: second, paths: ["tests"] });
    assert.equal(store.acquire(third).kind, "busy");
    assert.equal(store.finish("other-1", "coordinator-1", 130, "paused"), true);
    assert.equal(store.acquire(third).kind, "acquired");
    assert.equal(store.finish("attempt-1", "coordinator-1", 150, "failed"), true);
    for (let n = 2; n <= 4; n += 1) {
      const id = "attempt-" + n;
      assert.equal(store.acquire(lease({ id, now: 150 + n })).attempt.number, n);
      assert.equal(store.finish(id, "coordinator-1", 151 + n, "failed"), true);
    }
    assert.equal(store.acquire(lease({ id: "attempt-5", now: 160 })).kind, "exhausted");
    assert.deepEqual(store.latestAttempts().map(row => [row.issueId, row.number, row.status]), [
      ["AUTO-02", 4, "failed"], ["OTHER", 1, "paused"], ["THIRD", 1, "running"],
    ]);
  } finally {
    store.close();
    await rm(directory, { recursive: true, force: true });
  }
});

test("una integración comprobada sin evidencia local queda bloqueada y no se repite", () => {
  const store = openExecutionStore(":memory:");
  try {
    assert.equal(store.acquire(lease()).kind, "acquired");
    assert.equal(store.advance("attempt-1", "coordinator-1", 119, "reviewing", {
      checks: { outcome: "passed", detail: "other SHA" },
    }), false);
    assert.equal(store.advance("attempt-1", "coordinator-1", 120, "reviewing", { headSha: "synthetic-head" }), true);
    assert.equal(store.advance("attempt-1", "coordinator-1", 121, "checks"), true);
    assert.equal(store.reconcileStopped("attempt-1", 200, "Proceso sintético terminado"), false);
    const retry = lease({ id: "attempt-2", now: 200, expires: 300 });
    assert.equal(store.acquire(retry).kind, "busy");
    assert.equal(store.reconcileStopped("attempt-1", 200, "Proceso sintético terminado", "synthetic-head"), true);
    assert.equal(store.getAttempt("attempt-1").status, "blocked");
    assert.equal(store.acquire(retry).kind, "settled");
  } finally { store.close(); }
});

test("el reporte diario lee SQLite sin modificarla y omite evidencia privada", async () => {
  const directory = await mkdtemp(join(tmpdir(), "caspian-report-"));
  const path = join(directory, "state.sqlite");
  const missing = join(directory, "missing.sqlite");
  const command = fileURLToPath(new URL("../tools/orchestrator/src/daily-report.ts", import.meta.url));
  const now = new Date(2026, 11, 11, 12).getTime();
  try {
    const store = openExecutionStore(path);
    try {
      const state = lease({ issueId: "32", now, expires: now + 1_000 });
      assert.equal(store.acquire(state).kind, "acquired");
      assert.equal(store.recordUsage(state.id, "observed", "implementer", now + 1,
        { inputTokens: 12, cachedInputTokens: 3, outputTokens: 4 }), true);
      assert.equal(store.recordUsage(state.id, "unknown", "reviewer", now + 2, null), true);
      assert.equal(store.finish(state.id, state.owner, now + 3, "failed", { error: "mensaje-confidencial-de-prueba" }), true);
    } finally {
      store.close();
    }
    const before = await readFile(path);
    const report = execFileSync(process.execPath, [command, path, "2026-12-11"], { encoding: "utf8" });
    assert.match(report, /#32 · intento 1 · failed/u);
    assert.match(report, /entrada 12 \(3 en caché\) · salida 4/u);
    assert.match(report, /reviewer · entrada desconocida .* eventos sin medición 1/u);
    assert.doesNotMatch(report, /mensaje-confidencial|coordinator-1|state\.sqlite/u);
    assert.match(execFileSync(process.execPath, [command, path, "2026-12-12"], { encoding: "utf8" }), /Sin intentos finalizados/u);
    assert.throws(() => execFileSync(process.execPath, [command, path, "2026-02-30"], { stdio: "pipe" }), /Fecha inválida/u);
    assert.throws(() => execFileSync(process.execPath, [command, missing, "2026-12-11"], { stdio: "pipe" }), /No se pudo leer/u);
    await assert.rejects(readFile(missing), { code: "ENOENT" });
    assert.deepEqual(await readFile(path), before);
    const legacy = new DatabaseSync(path);
    try {
      legacy.exec("DROP TABLE deferred_launch; DROP TABLE attempt_setup; ALTER TABLE attempt DROP COLUMN checks_outcome");
    } finally {
      legacy.close();
    }
    const legacyReport = execFileSync(process.execPath, [command, path, "2026-12-11"], { encoding: "utf8" });
    assert.equal(legacyReport, report);
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});

test("los controles del piloto se comparten entre procesos y stop es definitivo", async () => {
  const directory = await mkdtemp(join(tmpdir(), "caspian-pilot-control-"));
  const path = join(directory, "pilot #1.sqlite");
  const missing = join(directory, "missing.sqlite");
  const unrelated = join(directory, "unrelated.sqlite");
  const command = fileURLToPath(new URL("../tools/orchestrator/src/pilot-control.ts", import.meta.url));
  const invoke = (action, database = path) => execFileSync(process.execPath, [command, database, action], { encoding: "utf8", stdio: "pipe" });
  try {
    const store = openExecutionStore(path);
    try {
      assert.match(invoke("status"), /piloto: paused/u);
      assert.match(invoke("resume"), /piloto: ready/u);
      assert.equal(store.pilotMode(), "ready");
      assert.match(invoke("pause"), /piloto: paused/u);
      assert.equal(store.pilotMode(), "paused");
      assert.match(invoke("resume"), /piloto: ready/u);
      assert.match(invoke("stop"), /piloto: stopped/u);
      assert.equal(store.pilotMode(), "stopped");
      assert.match(invoke("stop"), /piloto: stopped/u);
      assert.throws(() => invoke("resume"), /definitivo/u);
      assert.equal(store.pilotMode(), "stopped");
      assert.equal(store.latestAttempts().length, 0);
    } finally {
      store.close();
    }
    assert.throws(() => invoke("invalid"), /Acción inválida/u);
    assert.throws(() => invoke("status", missing), /No se pudo abrir/u);
    assert.throws(() => invoke("resume", missing), /No se pudo abrir/u);
    await assert.rejects(readFile(missing), { code: "ENOENT" });
    const other = new DatabaseSync(unrelated);
    try {
      other.exec("CREATE TABLE unrelated (id INTEGER)");
      const before = await readFile(unrelated);
      assert.throws(() => invoke("resume", unrelated), /No se pudo abrir/u);
      assert.deepEqual(await readFile(unrelated), before);
    } finally {
      other.close();
    }
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});
