import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { mkdtemp, readFile, rm, rmdir, writeFile } from "node:fs/promises";
import { homedir, release, tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { setTimeout as delay } from "node:timers/promises";
import { runCodexProcess } from "../tools/orchestrator/src/adapters/codex-process.ts";

const wsl = process.platform === "linux" && release().toLowerCase().includes("microsoft") &&
  existsSync(`/run/user/${process.getuid?.()}/bus`);
const supportsProcessTree = process.platform === "win32" || wsl;
const probeRoot = wsl ? process.cwd() : tmpdir();
const descendantProgram = [
  'const { existsSync, writeFileSync } = require("node:fs")',
  'const marker = process.argv[1]',
  'writeFileSync(marker, String(process.pid))',
  'setInterval(() => { if (existsSync(marker + ".check")) writeFileSync(marker + ".alive", "alive") }, 20)',
  'setTimeout(() => process.exit(0), 6000)',
].join("; ");

async function assertDescendantStopped(marker, pid) {
  if (wsl) {
    // The synthetic child and the host see different PIDs.
    await writeFile(marker + ".check", "");
    await delay(150);
    await assert.rejects(readFile(marker + ".alive"), { code: "ENOENT" });
  } else {
    assert.throws(() => process.kill(pid, 0), { code: "ESRCH" });
  }
}

async function removeProbe(directory, marker) {
  for (const path of [marker, marker + ".check", marker + ".alive"]) await rm(path, { force: true });
  await rmdir(directory);
}

function invocation(program, overrides = {}) {
  return { executable: process.execPath, args: ["-e", program], cwd: process.cwd(), timeoutMs: 2000, ...overrides };
}

test("cierra el árbol aunque el proceso principal salga primero", { skip: !supportsProcessTree }, async () => {
  const directory = await mkdtemp(join(probeRoot, "caspian-orphan-"));
  const marker = join(directory, "pid");
  const program = [
    'const { existsSync } = require("node:fs")',
    'require("node:child_process").spawn(process.execPath, ["-e", process.argv[1], process.argv[2]], { stdio: "inherit", detached: process.platform === "linux" }).unref()',
    'setInterval(() => { if (existsSync(process.argv[2])) process.exit(7) }, 20)',
  ].join("; ");

  try {
    const result = await runCodexProcess(invocation(program, {
      args: ["-e", program, descendantProgram, marker],
      timeoutMs: 4000,
    }), { dryRun: false });
    assert.deepEqual(result, { status: "exited", exitCode: 7, turn: { status: "failed" } });
    const pid = Number(await readFile(marker, "utf8"));
    assert.ok(pid > 0);
    await assertDescendantStopped(marker, pid);
  } finally {
    await removeProbe(directory, marker);
  }
});

test("dry-run omite el proceso incluso cuando el ejecutable no existe", async () => {
  const result = await runCodexProcess(invocation("", { executable: "caspian-nonexistent-fixture" }), { dryRun: true });
  assert.deepEqual(result, { status: "dry-run" });
});

test("rechaza argumentos con NUL antes de iniciar el proceso", () => {
  assert.throws(() => runCodexProcess(invocation("test\0extra"), { dryRun: false }), TypeError);
});

test("lee JSONL de un proceso local y conserva su código de salida", { skip: !supportsProcessTree }, async () => {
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

test("distingue un ejecutable ausente de una salida legítima con código 125", { skip: !supportsProcessTree }, async () => {
  const missing = await runCodexProcess(invocation("", { executable: "caspian-nonexistent-fixture" }), { dryRun: false });
  assert.deepEqual(missing, { status: "interrupted", reason: "process-error" });
  const failed = await runCodexProcess(invocation("process.exit(125)"), { dryRun: false });
  assert.deepEqual(failed, { status: "exited", exitCode: 125, turn: { status: "failed" } });
});

test("WSL distingue una señal de la salida legítima con código 125", { skip: !wsl }, async () => {
  const result = await runCodexProcess(invocation('process.kill(process.pid, "SIGKILL")'), { dryRun: false });
  assert.deepEqual(result, { status: "interrupted", reason: "process-error" });
});

test("WSL oculta el gestor de usuario y los discos de Windows al agente", { skip: !wsl }, async () => {
  const program = [
    'const { existsSync } = require("node:fs")',
    'if (["/run/user", "/run/dbus", "/mnt/c", "/sys/fs/cgroup/cgroup.procs"].some(existsSync)) process.exit(17)',
  ].join("; ");
  const result = await runCodexProcess(invocation(program), { dryRun: false });
  assert.deepEqual(result, { status: "exited", exitCode: 0, turn: { status: "unmeasured" } });
});

test("WSL mantiene en solo lectura los archivos fuera del checkout", { skip: !wsl }, async () => {
  const directory = await mkdtemp(join(homedir(), "caspian-readonly-"));
  const marker = join(directory, "config");
  try {
    await writeFile(marker, "original");
    const program = 'require("node:fs").writeFileSync(process.argv[1], "changed")';
    const result = await runCodexProcess(invocation(program, { args: ["-e", program, marker] }), { dryRun: false });
    assert.deepEqual(result, { status: "exited", exitCode: 1, turn: { status: "failed" } });
    assert.equal(await readFile(marker, "utf8"), "original");
  } finally {
    await removeProbe(directory, marker);
  }
});

test("el entorno del agente excluye credenciales del coordinador", { skip: !supportsProcessTree }, async () => {
  const prior = process.env.CASPIAN_COORDINATOR_CREDENTIAL_PROBE;
  process.env.CASPIAN_COORDINATOR_CREDENTIAL_PROBE = "synthetic";
  try {
    const program = 'if (process.env.CASPIAN_COORDINATOR_CREDENTIAL_PROBE) process.exit(17)';
    const result = await runCodexProcess(invocation(program), { dryRun: false });
    assert.deepEqual(result, { status: "exited", exitCode: 0, turn: { status: "unmeasured" } });
  } finally {
    if (prior === undefined) delete process.env.CASPIAN_COORDINATOR_CREDENTIAL_PROBE;
    else process.env.CASPIAN_COORDINATOR_CREDENTIAL_PROBE = prior;
  }
});

test("termina un proceso al vencer el timeout y permite cancelar", { skip: !supportsProcessTree }, async () => {
  const program = "setInterval(() => {}, 10000)";
  const timed = await runCodexProcess(invocation(program, { timeoutMs: 100 }), { dryRun: false });
  assert.deepEqual(timed, { status: "interrupted", reason: "terminated" });

  const controller = new AbortController();
  const running = runCodexProcess(invocation(program, { signal: controller.signal }), { dryRun: false });
  controller.abort();
  assert.deepEqual(await running, { status: "interrupted", reason: "cancelled" });
});

test("requiere un mecanismo soportado de contención para ejecutar agentes", { skip: supportsProcessTree }, async () => {
  assert.deepEqual(await runCodexProcess(invocation("process.exit(0)"), { dryRun: false }), {
    status: "interrupted", reason: "process-error",
  });
});

for (const reason of ["cancelled", "terminated"]) {
  test(`termina también el proceso descendiente al devolver ${reason}`, { skip: !supportsProcessTree }, async () => {
    const directory = await mkdtemp(join(probeRoot, "caspian-cancel-"));
    const marker = join(directory, "pid");
    const controller = new AbortController();
    const program = 'require("node:child_process").spawn(process.execPath, ["-e", process.argv[1], process.argv[2]], { stdio: "ignore", detached: process.platform === "linux" }); setTimeout(() => {}, 6000)';
    const running = runCodexProcess(invocation(program, {
      args: ["-e", program, descendantProgram, marker],
      timeoutMs: reason === "cancelled" ? 5000 : 2500,
      signal: controller.signal,
    }), { dryRun: false });

    try {
      let pid;
      for (let attempt = 0; attempt < 100 && !pid; attempt++) {
        try {
          pid = Number(await readFile(marker, "utf8"));
        } catch (error) {
          if (error.code !== "ENOENT") throw error;
          await delay(20);
        }
      }
      assert.ok(pid > 0);
      if (!wsl) assert.doesNotThrow(() => process.kill(pid, 0));
      if (reason === "cancelled") controller.abort();
      assert.deepEqual(await running, { status: "interrupted", reason });
      await assertDescendantStopped(marker, pid);
    } finally {
      controller.abort();
      await running;
      await removeProbe(directory, marker);
    }
  });
}
