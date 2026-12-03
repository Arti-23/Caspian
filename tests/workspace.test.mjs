import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

function readManifest(path) {
  return JSON.parse(readFileSync(new URL(path, import.meta.url), "utf8"));
}

test("la tienda se instala sin depender del orquestador local", () => {
  const web = readManifest("../apps/web/package.json");
  const orchestrator = readManifest("../tools/orchestrator/package.json");
  for (const section of ["dependencies", "peerDependencies", "optionalDependencies", "devDependencies"]) {
    assert.ok(!Object.hasOwn(web[section] ?? {}, orchestrator.name), section);
  }
});
