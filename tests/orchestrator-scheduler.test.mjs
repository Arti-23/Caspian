import assert from "node:assert/strict";
import { test } from "node:test";
import { selectIssues } from "../tools/orchestrator/src/scheduler/select.ts";

function issue(id, paths, overrides = {}) {
  return { id, paths, state: "ready", priority: 1, dependencies: [], attempts: 0, protected: false, ...overrides };
}

test("elige hasta dos issues por prioridad y evita solapamientos de rutas en Windows", () => {
  assert.deepEqual(selectIssues([
    issue("LOW", ["tests"]),
    issue("CHILD", ["apps/web/src"], { priority: 2 }),
    issue("HIGH", ["Apps/Web"], { priority: 3 }),
    issue("EXTRA", ["docs"], { priority: 0 }),
  ]), ["HIGH", "LOW"]);
});

test("descuenta trabajo en revisión y continúa con una issue independiente", () => {
  assert.deepEqual(selectIssues([
    issue("ACTIVE", ["pnpm-lock.yaml"], { state: "reviewing" }),
    issue("COLLISION", ["pnpm-lock.yaml"], { priority: 2 }),
    issue("BLOCKED", ["tools"], { state: "blocked" }),
    issue("NEXT", ["apps"]),
  ]), ["NEXT"]);
});

test("exige dependencias fusionadas, alcance válido e intentos disponibles", () => {
  assert.deepEqual(selectIssues([
    issue("DONE", [], { state: "merged" }),
    issue("NEXT", ["docs"], { dependencies: ["DONE"], attempts: 3 }),
    issue("EXHAUSTED", ["tools"], { attempts: 4 }),
    issue("UNKNOWN_DEP", ["tests"], { dependencies: ["UNKNOWN"] }),
    issue("UNMERGED_DEP", ["tests"], { dependencies: ["EXHAUSTED"] }),
    issue("PROTECTED", [".github"], { protected: true }),
    issue("UNKNOWN_SCOPE", []),
    issue("INVALID_SCOPE", ["apps", "../tests"]),
  ]), ["NEXT"]);
});

test("una ejecución activa sin alcance conocido impide asignar otro trabajo", () => {
  assert.deepEqual(selectIssues([
    issue("ACTIVE", [], { state: "running" }),
    issue("NEXT", ["docs"]),
  ]), []);
});
