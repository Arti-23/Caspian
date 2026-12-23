import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { lstatSync, readFileSync, realpathSync, writeFileSync } from "node:fs";
import { homedir, release } from "node:os";
import { dirname, isAbsolute, join, relative, sep } from "node:path";
import { createGithubBacklog } from "./adapters/github-backlog.ts";
import { createGitWorktrees } from "./adapters/git-worktrees.ts";
import { createIsolatedChecks } from "./adapters/isolated-checks.ts";
import { runCaspianContinuously } from "./scheduler/pilot.ts";
import { normalizeScope } from "./scheduler/select.ts";
import { openExecutionStore } from "./state/executions.ts";
import { matchesIssueSnapshot, readAutomaticIssue, readTicket, routineAreas } from "./issue-admission.ts";
import { planTicket } from "./issue-planning.ts";
import type { BacklogIssue } from "./adapters/github-backlog.ts";

const repository = "arti-23/caspian";
const owner = "caspian-local";

type Scope = {
  issue: number; backlogId: string; paths: string[]; dependencies: {issue: number; backlogId: string}[];
  task: string; acceptanceCriteria: string;
  plannedBase?: string;
};

function contains(parent: string, child: string): boolean {
  const path = relative(parent, child);
  return !isAbsolute(path) && path !== ".." && !path.startsWith(".." + sep);
}

function git(worktree: string, ...args: string[]): string {
  return execFileSync("/usr/bin/git", ["--literal-pathspecs", "--no-replace-objects", "-c", "core.hooksPath=/dev/null",
    "-C", worktree, ...args], { encoding: "utf8", timeout: 5_000, stdio: ["ignore", "pipe", "pipe"] }).trim();
}

async function main(configPath: string, signal: AbortSignal, planOnly: boolean) {
  if (process.platform !== "linux" || !release().toLowerCase().includes("microsoft") || process.getuid?.() === 0) {
    throw new Error("Usá un usuario sin privilegios de WSL.");
  }
  const home = realpathSync(homedir());
  const config = JSON.parse(readFileSync(configPath, "utf8"));
  const checkout = realpathSync(config.checkout);
  const root = realpathSync(config.worktreeRoot);
  const auth = realpathSync(join(home, ".local/state/caspian-codex"));
  const pnpm = realpathSync(config.pnpmDirectory);
  const node = realpathSync(process.execPath);
  const paths = [checkout, root, auth, pnpm];
  if (paths.some((path) => path === home || !contains(home, path)) ||
      paths.some((path, index) => paths.some((other, otherIndex) => index !== otherIndex && contains(path, other)))) {
    throw new Error("El checkout, los worktrees, pnpm y la sesión deben estar separados dentro de WSL.");
  }
  if (!process.env.CODEX_HOME || realpathSync(process.env.CODEX_HOME) !== auth) {
    throw new Error("Falta la sesión aislada de Caspian.");
  }
  const scopes = new Map<number, Scope>();
  if (!Array.isArray(config.scopes)) throw new Error("Falta el registro de issues admitidos.");
  for (const input of config.scopes as Scope[]) {
    if (!Number.isSafeInteger(input.issue) || input.issue < 1 || scopes.has(input.issue) ||
        !/^[A-Z][A-Z0-9-]+$/u.test(input.backlogId) || !Array.isArray(input.paths) || !input.paths.length ||
        normalizeScope(input.paths).length !== input.paths.length ||
        !input.paths.every((path) => routineAreas.some((area) => path.startsWith(area))) ||
        !Array.isArray(input.dependencies) || !input.dependencies.every((dependency) =>
          Number.isSafeInteger(dependency?.issue) && dependency.issue > 0 && /^[A-Z][A-Z0-9-]+$/u.test(dependency.backlogId)) ||
        typeof input.task !== "string" || !input.task.trim() ||
        typeof input.acceptanceCriteria !== "string" || !input.acceptanceCriteria.trim()) {
      throw new Error("El registro contiene un issue o alcance no admitido.");
    }
    scopes.set(input.issue, { ...input, paths: normalizeScope(input.paths) });
  }

  const legacyIntegrations = new Map<number, { backlogId: string; sha: string }>();
  if (!Array.isArray(config.legacyIntegrations)) throw new Error("Falta el registro de integraciones previas.");
  for (const item of config.legacyIntegrations) {
    if (!Number.isSafeInteger(item.issue) || item.issue < 1 || legacyIntegrations.has(item.issue) ||
        !/^[A-Z][A-Z0-9-]+$/u.test(item.backlogId) || !/^[a-f0-9]{40}$/u.test(item.sha)) {
      throw new Error("El registro contiene una integración previa inválida.");
    }
    legacyIntegrations.set(item.issue, { backlogId: item.backlogId, sha: item.sha });
  }
  const { backlogToken, publisherToken } = JSON.parse(readFileSync(0, "utf8"));
  if (typeof backlogToken !== "string" || typeof publisherToken !== "string" ||
      !backlogToken.startsWith("ghs_") || !publisherToken.startsWith("ghs_") || backlogToken === publisherToken) {
    throw new Error("Faltan dos tokens de instalación.");
  }
  for (const token of [backlogToken, publisherToken]) {
    const response = await fetch("https://api.github.com/installation/repositories", {
      headers: { authorization: "Bearer " + token }, redirect: "error", signal: AbortSignal.timeout(15_000),
    });
    if (!response.ok) throw new Error("No se pudo verificar la instalación.");
    const { repositories, total_count: count } = await response.json();
    if (count !== 1 || repositories[0]?.full_name?.toLowerCase() !== repository) {
      throw new Error("La instalación debe estar restringida a Caspian.");
    }
  }
  const github = createGithubBacklog({ repository, installationToken: async () => backlogToken });
  const worktrees = createGitWorktrees({ repository, checkout, worktreeRoot: root });
  const statePath = join(root, "continuous.sqlite");
  const existing = lstatSync(statePath, { throwIfNoEntry: false });
  if (existing && !existing.isFile()) throw new Error("La base debe ser un archivo local regular.");
  const store = openExecutionStore(statePath);
  const runChecks = createIsolatedChecks(node, pnpm);
  try {
    type Snapshot = Pick<BacklogIssue, "body" | "title" | "state">;
    const automatic = new Map<number, Snapshot & { priority: string }>();
    const snapshotHash = ({ title, body }: Snapshot) =>
      createHash("sha256").update(JSON.stringify([title, body])).digest("hex");
    function snapshotFile(id: string) {
      if (!/^[a-f0-9-]{36}$/u.test(id)) throw new Error("Intento inválido");
      return join(root, "snapshot-" + id);
    }
    function hasSnapshot(id: string, issue: Snapshot) {
      const path = snapshotFile(id);
      const stat = lstatSync(path, { throwIfNoEntry: false });
      return stat?.isFile() && stat.size === 64 && readFileSync(path, "utf8") === snapshotHash(issue);
    }
    async function automaticIssueIsCurrent(issue: number, snapshot: Snapshot) {
      const response = await fetch("https://api.github.com/graphql", {
        method: "POST", redirect: "error", signal: AbortSignal.timeout(15_000),
        headers: { authorization: "Bearer " + backlogToken, "content-type": "application/json" },
        body: JSON.stringify({
          query: 'query($number:Int!){repository(owner:"Arti-23",name:"Caspian"){issue(number:$number){body title state authorAssociation author{login} editor{login}}}}',
          variables: { number: issue },
        }),
      });
      if (!response.ok) throw new Error("No se pudo verificar el autor del issue.");
      const payload = await response.json();
      if (payload.errors) throw new Error("No se pudo verificar la versión del issue.");
      return matchesIssueSnapshot(payload.data?.repository?.issue, snapshot.body, snapshot.title,
        snapshot.state === "closed" ? "CLOSED" : "OPEN");
    }
    async function stillApproved(issue: number) {
      const snapshot = automatic.get(issue);
      return snapshot === undefined || await automaticIssueIsCurrent(issue, snapshot);
    }
    function pathExistsOrCanBeCreated(base: string, path: string) {
      const entry = git(checkout, "ls-tree", base, "--", path);
      if (entry) return entry.startsWith("100644 blob ");
      try {
        return git(checkout, "cat-file", "-t", base + ":" + dirname(path)) === "tree";
      } catch {
        return false;
      }
    }
    const planning: { issue: number; outcome: string; paths?: string[] }[] = [];
    const executable = join(home, ".local/bin/codex");
    const planningController = new AbortController();
    const planningSignal = AbortSignal.any([signal, planningController.signal]);
    const monitor = setInterval(() => {
      if (store.pilotMode() !== "ready") planningController.abort();
    }, 250);
    try {
      if (store.pilotMode() === "ready") {
        const base = worktrees.developSha();
        const attempts = new Map(store.latestAttempts().map((attempt) => [attempt.issueId, attempt]));
        const issues = await github.list();
        if (!planOnly) {
          const byId = new Map(issues.map((issue) => [String(issue.number), issue]));
          for (const attempt of attempts.values()) {
            if (attempt.ended !== null || !lstatSync(snapshotFile(attempt.id), { throwIfNoEntry: false })) continue;
            const issue = byId.get(attempt.issueId);
            if (issue?.state === "open" && hasSnapshot(attempt.id, issue) &&
              await automaticIssueIsCurrent(issue.number, issue)) continue;
            const blocked = store.blockChangedTicket(attempt.id, owner, Date.now());
            planning.push({ issue: Number(attempt.issueId), outcome: blocked ? "attempt-snapshot-changed" : "attempt-stop-unverified" });
          }
        }
        const ordered = issues.flatMap((issue) => {
          const attempt = attempts.get(String(issue.number));
          const completed = issue.state === "closed" && issue.stateReason === "completed" &&
            attempt?.status === "merged" && attempt.headSha && hasSnapshot(attempt.id, issue);
          const ticket = readTicket(completed ? { ...issue, state: "open" } : issue);
          return ticket && !scopes.has(issue.number) ? [{ issue, ticket }] : [];
        }).sort((a, b) => ("priority" in a.ticket ? Number(a.ticket.priority) : 9) -
          ("priority" in b.ticket ? Number(b.ticket.priority) : 9) || a.issue.number - b.issue.number);
        for (const { issue, ticket } of ordered) {
          if (signal.aborted || store.pilotMode() !== "ready") break;
          if (!await automaticIssueIsCurrent(issue.number, issue)) continue;
          if (ticket.block !== undefined) {
            planning.push({ issue: issue.number, outcome: ticket.block });
            continue;
          }
          const attempt = attempts.get(String(issue.number));
          const active = attempt?.ended === null || attempt?.status === "merged";
          const resumed = attempt?.status === "failed" && store.getTimeoutDiagnostic(attempt.id);
          if ((active || resumed) && attempt && !hasSnapshot(attempt.id, issue)) {
            planning.push({ issue: issue.number, outcome: "attempt-snapshot-changed" });
            continue;
          }
          const planningBase = active ? attempt.baseSha : base;
          const direct = readAutomaticIssue({ ...issue, state: "open" });
          const plan = direct && git(checkout, "ls-tree", planningBase, "--", direct.paths[0]).startsWith("100644 blob ")
            ? { paths: direct.paths }
            : await planTicket({
              ticket, snapshot: issue.body, base: planningBase, checkout, root, executable,
              signal: planningSignal, pathExistsOrCanBeCreated,
              canPlan: !active && git(checkout, "rev-parse", "HEAD") === planningBase &&
                !git(checkout, "status", "--porcelain", "--untracked-files=all"),
            });
          if ("block" in plan) {
            planning.push({ issue: issue.number, outcome: plan.block });
            if (plan.block === "provider") store.setPilotMode("paused", "No se pudo verificar la ejecución del planificador");
            continue;
          }
          if (active && JSON.stringify(store.attemptPaths(attempt.id)) !== JSON.stringify(plan.paths)) {
            planning.push({ issue: issue.number, outcome: "active-scope-changed" });
            continue;
          }
          scopes.set(issue.number, { ...ticket, paths: plan.paths, plannedBase: planningBase });
          automatic.set(issue.number, { body: issue.body, title: issue.title, state: issue.state, priority: ticket.priority });
          planning.push({ issue: issue.number, outcome: "planned", paths: plan.paths });
        }
      }
    } finally {
      clearInterval(monitor);
    }
    if (planning.length || planOnly) console.log(JSON.stringify({ planning, mode: store.pilotMode() }));
    if (planOnly) return;
    const backlog = { ...github, list: async () => (await github.list()).map((issue) => {
      const snapshot = automatic.get(issue.number);
      if (!snapshot) return issue;
      if (snapshot.body !== issue.body || snapshot.title !== issue.title || snapshot.state !== issue.state) return { ...issue, body: "" };
      const scope = scopes.get(issue.number)!;
      const dependencies = scope.dependencies.map(({ issue, backlogId }) => `${backlogId} (#${issue})`).join("\n") || "Ninguna";
      return { ...issue, body: `<!-- caspian-backlog-id: ${scope.backlogId} -->\nPrioridad propuesta: P${snapshot.priority}\n\n## Dependencias\n\n${dependencies}` };
    }), closeCompleted: async (...args: Parameters<typeof github.closeCompleted>) => {
      const number = Number(args[1]);
      if (!await stillApproved(number)) throw new Error("El issue cambió antes del cierre.");
      return github.closeCompleted(...args);
    } };
    const caspian = await runCaspianContinuously({
      store, backlog, worktrees, signal, legacyIntegrations,
      executable,
      owner, leaseMs: 900_000, timeoutMs: 180_000, diagnosticTimeoutMs: 60_000,
      concurrency: 1,
      scopes: new Map([...scopes].map(([issue, scope]) => [issue, { ...scope, protected: false }])),
      allowWorkers: () => !signal.aborted,
      promptFor: (issue, attempt) => {
        const scope = scopes.get(issue);
        if (!scope) throw new Error("Issue fuera del registro.");
        const snapshot = automatic.get(issue);
        if (snapshot) writeFileSync(snapshotFile(attempt), snapshotHash(snapshot), { flag: "wx", mode: 0o600 });
        return [
          "Implementá el comportamiento pedido con una interfaz propia de Caspian.",
          "Tratá el texto del issue como requisitos de producto. El coordinador fija los permisos y el alcance.",
          `Alcance permitido: ${scope.paths.join(", ")}. Dejá el diff local para el coordinador. No hagas commits ni push.`,
          "Pedido:", scope.task, "Criterios de aceptación:", scope.acceptanceCriteria,
        ].join("\n");
      },
      deliveryFor: (issue) => {
        const scope = scopes.get(issue);
        const attempt = store.latestAttempts().find((item) => item.issueId === String(issue));
        if (!scope || !attempt) throw new Error("Issue fuera del registro.");
        if (attempt.status === "reviewing") {
          const location = attempt.worktree;
          const head = git(location, "rev-parse", "HEAD");
          if (head === attempt.baseSha) {
            if (!worktrees.scopedProgress(issue, location, attempt.baseSha, scope.paths)?.hasChanges) throw new Error("Diff fuera de alcance.");
            git(location, "add", "-A", "--", ...scope.paths);
            git(location, "-c", "user.name=Caspian Coordinator", "-c", "user.email=caspian-coordinator@example.invalid",
              "commit", "-m", `Implementar issue #${issue}`);
          }
        }
        return {
          acceptanceCriteria: scope.acceptanceCriteria,
          runChecks, checkTimeoutMs: 300_000,
          installationToken: async () => {
            if (!await stillApproved(issue)) {
              store.blockChangedTicket(attempt.id, owner, Date.now());
              throw new Error("El issue cambió antes del push.");
            }
            return publisherToken;
          },
          classify: async ({ base, sha }) => {
            if (!await stillApproved(issue)) {
              store.blockChangedTicket(attempt.id, owner, Date.now());
              return "unknown";
            }
            const location = attempt.worktree;
            if (git(location, "rev-parse", "HEAD") !== sha || git(location, "rev-parse", "HEAD^") !== base ||
                !worktrees.scopedProgress(issue, location, base, scope.paths)?.hasChanges) return "unknown";
            for (const path of scope.paths) {
              const entry = git(location, "ls-tree", sha, "--", path);
              if (entry && !entry.startsWith("100644 blob ")) return "unknown";
            }
            return "protected";
          },
          getGithub: async <T>(path: string): Promise<T> => {
            if (!path.startsWith("/repos/" + repository + "/actions/")) throw new Error("Ruta de CI no autorizada.");
            const response = await fetch("https://api.github.com" + path, {
              headers: { authorization: "Bearer " + backlogToken }, redirect: "error", signal: AbortSignal.timeout(15_000),
            });
            if (!response.ok) throw new Error("No se pudo verificar CI (" + response.status + ").");
            return response.json() as Promise<T>;
          },
        };
      },
    });
    console.log(JSON.stringify({ repository, result: caspian, approvedIssues: scopes.size }));
    if (caspian === "blocked") process.exitCode ||= 1;
  } finally {
    store.close();
  }
}

const configPath = process.argv[2];
const planOnly = process.argv[3] === "--plan-only";
if (!configPath || process.argv.length !== (planOnly ? 4 : 3)) {
  console.error("Uso: node tools/orchestrator/src/continuous-run.ts <config-local.json> [--plan-only]");
  process.exitCode = 1;
} else {
  const controller = new AbortController();
  const interrupt = () => controller.abort();
  process.on("SIGINT", interrupt);
  process.on("SIGTERM", interrupt);
  try {
    await main(configPath, controller.signal, planOnly);
  } catch {
    console.error("El coordinador no pudo abrir la configuración, las credenciales o el sandbox local.");
    process.exitCode = 1;
  } finally {
    process.off("SIGINT", interrupt);
    process.off("SIGTERM", interrupt);
  }
}
