import { spawnSync } from "node:child_process";
import { lstatSync, readFileSync, realpathSync } from "node:fs";
import { homedir, release } from "node:os";
import { isAbsolute, join, relative, sep } from "node:path";
import { createGitWorktrees } from "./adapters/git-worktrees.ts";
import { createPublicGithubBacklog } from "./adapters/github-backlog.ts";
import { runSandboxPilotCycle } from "./scheduler/pilot.ts";
import { openExecutionStore } from "./state/executions.ts";

const repository = "arti-23/caspian-automation-sandbox";
const fixtures = new Map([
  [7, { backlogId: "PILOT-01", path: ".caspian-fixtures/pilot-01.txt" }],
  [8, { backlogId: "PILOT-02", path: ".caspian-fixtures/pilot-02.txt" }],
]);

function strictlyWithin(child: string, parent: string): boolean {
  const path = relative(parent, child);
  return path !== "" && path !== ".." && !path.startsWith(".." + sep) && !isAbsolute(path);
}

function authenticate(home: string, stateRoot: string) {
  const state = process.env.CODEX_HOME;
  if (!state) throw new RangeError("Configurá CODEX_HOME con la sesión aislada de Caspian.");
  const stateDirectory = realpathSync(state);
  if (stateDirectory !== stateRoot && !strictlyWithin(stateDirectory, stateRoot)) {
    throw new RangeError("CODEX_HOME debe apuntar a la sesión aislada de Caspian.");
  }
  const status = spawnSync(join(home, ".local/bin/codex"), ["login", "status"], {
    env: { HOME: home, PATH: process.env.PATH, CODEX_HOME: stateDirectory },
    encoding: "utf8", stdio: ["ignore", "pipe", "pipe"], timeout: 5_000,
  });
  if (status.status !== 0 || ![status.stdout, status.stderr].some((stream) => stream?.includes("Logged in using ChatGPT"))) {
    throw new RangeError("La sesión aislada debe estar autenticada con ChatGPT.");
  }
}

async function runPilot(checkoutPath: string, rootPath: string, issue: number, signal: AbortSignal) {
  if (process.platform !== "linux" || !release().toLowerCase().includes("microsoft") || process.getuid?.() === 0) {
    throw new RangeError("Ejecutá el piloto con el usuario aislado de WSL.");
  }
  const fixture = fixtures.get(issue);
  if (!fixture) throw new RangeError("El fixture debe ser el issue 7 u 8 del sandbox.");
  const home = realpathSync(homedir());
  const checkout = realpathSync(checkoutPath);
  const worktreeRoot = realpathSync(rootPath);
  if (!strictlyWithin(checkout, home) || !strictlyWithin(worktreeRoot, home) || checkout === worktreeRoot ||
      strictlyWithin(checkout, worktreeRoot) || strictlyWithin(worktreeRoot, checkout)) {
    throw new RangeError("El checkout y el directorio de trabajo deben ser carpetas separadas dentro del usuario de WSL.");
  }
  const stateRoot = realpathSync(join(home, ".local/state/caspian-codex"));
  if (!strictlyWithin(stateRoot, home) || [checkout, worktreeRoot].some((path) =>
    path === stateRoot || strictlyWithin(path, stateRoot) || strictlyWithin(stateRoot, path))) {
    throw new RangeError("Separá el área de trabajo del estado de autenticación.");
  }
  const worktrees = createGitWorktrees({ repository, checkout, worktreeRoot });
  const statePath = join(worktreeRoot, "pilot.sqlite");
  const existingState = lstatSync(statePath, { throwIfNoEntry: false });
  if (existingState && !existingState.isFile()) throw new RangeError("pilot.sqlite debe ser un archivo local.");
  const store = openExecutionStore(statePath);
  try {
    if (store.pilotMode() !== "ready") {
      console.log(`Estado del piloto: ${store.pilotMode()}. Sin ejecuciones iniciadas.`);
      return;
    }
    authenticate(home, stateRoot);
    const result = await runSandboxPilotCycle({
      store, worktrees, backlog: createPublicGithubBacklog(repository), signal,
      scopes: new Map([[issue, {
        backlogId: fixture.backlogId, paths: [fixture.path], dependencies: [], protected: false,
      }]]),
      owner: "sandbox-pilot", leaseMs: 240_000, executable: join(home, ".local/bin/codex"),
      timeoutMs: 120_000, diagnosticTimeoutMs: 45_000, allowWorkers: () => true,
      promptFor: () => `Tarea de prueba sintética del repositorio sandbox. Crea ${fixture.path} con una línea que diga "Ejecución sintética de Caspian.". Deja el archivo para revisión local. No hagas commits ni push, no leas credenciales y no cambies otros archivos.`,
    });
    const attempt = store.latestAttempts().find((item) => item.issueId === String(issue));

    if (result.execution?.failures.length) process.exitCode ||= 1;
    if (result.execution?.assignments.length) {
      if (attempt?.status !== "reviewing") {
        process.exitCode ||= 1;
      } else {
        const path = join(attempt.worktree, fixture.path);
        const progress = worktrees.scopedProgress(issue, attempt.worktree, attempt.baseSha, [fixture.path]);
        const fixtureFile = lstatSync(path, { throwIfNoEntry: false });
        if (!progress?.hasChanges || !fixtureFile?.isFile() || fixtureFile.size > 128 ||
            readFileSync(path, "utf8").trim() !== "Ejecución sintética de Caspian.") {
          store.finish(attempt.id, attempt.owner, Date.now(), "blocked", { error: "Synthetic fixture did not match its approved scope" });
          throw new RangeError("El fixture generado no coincide con el alcance aprobado.");
        }
      }
    }
    console.log(`Estado del piloto: ${result.mode}. Issue #${issue}: ${attempt?.status ?? "sin intento"}.`);
  } finally {
    store.close();
  }
}

const [, , checkout, root, issue, ...rest] = process.argv;
if (!checkout || !root || !/^[78]$/u.test(issue ?? "") || rest.length) {
  console.error("Uso: node tools/orchestrator/src/pilot-run.ts <checkout-sandbox> <directorio-de-trabajo> <7|8>");
  process.exitCode = 1;
} else {
  const controller = new AbortController();
  function interrupt(code: number) {
    if (controller.signal.aborted) return;
    process.exitCode = code;
    controller.abort();
  }
  const onInterrupt = () => interrupt(130);
  const onTerminate = () => interrupt(143);

  process.on("SIGINT", onInterrupt);
  process.on("SIGTERM", onTerminate);
  try {
    await runPilot(checkout, root, Number(issue), controller.signal);
  } catch (error) {
    console.error(error instanceof RangeError ? error.message : "No se pudo ejecutar el ciclo supervisado del sandbox.");
    process.exitCode ||= 1;
  } finally {
    process.off("SIGINT", onInterrupt);
    process.off("SIGTERM", onTerminate);
  }
}
