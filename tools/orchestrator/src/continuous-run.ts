import { execFileSync } from "node:child_process";
import { lstatSync, readFileSync, realpathSync } from "node:fs";
import { homedir, release } from "node:os";
import { isAbsolute, join, relative, sep } from "node:path";
import { createGithubBacklog } from "./adapters/github-backlog.ts";
import { createGitWorktrees } from "./adapters/git-worktrees.ts";
import { createIsolatedChecks } from "./adapters/isolated-checks.ts";
import { runCaspianContinuously } from "./scheduler/pilot.ts";
import { normalizeScope } from "./scheduler/select.ts";
import { openExecutionStore } from "./state/executions.ts";
import { matchesIssueSnapshot, readAutomaticIssue, routineAreas } from "./issue-admission.ts";

const repository = "arti-23/caspian";

type Scope = {
  issue: number; backlogId: string; paths: string[]; dependencies: {issue: number; backlogId: string}[];
  task: string; acceptanceCriteria: string;
};

function contains(parent: string, child: string): boolean {
  const path = relative(parent, child);
  return !isAbsolute(path) && path !== ".." && !path.startsWith(".." + sep);
}

function git(worktree: string, ...args: string[]): string {
  return execFileSync("/usr/bin/git", ["--no-replace-objects", "-c", "core.hooksPath=/dev/null",
    "-C", worktree, ...args], { encoding: "utf8", timeout: 5_000, stdio: ["ignore", "pipe", "pipe"] }).trim();
}

async function main(configPath: string, signal: AbortSignal) {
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
    const automatic = new Map<number, string>();
    async function automaticIssueIsCurrent(issue: number, body: string) {
      const response = await fetch("https://api.github.com/graphql", {
        method: "POST", redirect: "error", signal: AbortSignal.timeout(15_000),
        headers: { authorization: "Bearer " + backlogToken, "content-type": "application/json" },
        body: JSON.stringify({
          query: 'query($number:Int!){repository(owner:"Arti-23",name:"Caspian"){issue(number:$number){body state authorAssociation author{login} editor{login}}}}',
          variables: { number: issue },
        }),
      });
      if (!response.ok) throw new Error("No se pudo verificar el autor del issue.");
      const payload = await response.json();
      return !payload.errors && matchesIssueSnapshot(payload.data?.repository?.issue, body);
    }
    async function stillApproved(issue: number) {
      const body = automatic.get(issue);
      return body === undefined || await automaticIssueIsCurrent(issue, body);
    }
    if (store.pilotMode() === "ready") {
      for (const issue of await github.list()) {
        const scope = readAutomaticIssue(issue);
        if (!scope || scopes.has(issue.number)) continue;
        const entry = git(checkout, "ls-tree", "origin/develop", "--", scope.paths[0]);
        if (!entry.startsWith("100644 blob ")) continue;
        if (!await automaticIssueIsCurrent(issue.number, issue.body)) continue;
        scopes.set(issue.number, scope);
        automatic.set(issue.number, issue.body);
      }
    }
    const backlog = { ...github, list: async () => (await github.list()).map((issue) => {
      if (!automatic.has(issue.number)) return issue;
      if (automatic.get(issue.number) !== issue.body || !readAutomaticIssue(issue)) return { ...issue, body: "" };
      return { ...issue, body: `<!-- caspian-backlog-id: UI-AUTO-${issue.number} -->\nPrioridad propuesta: P1\n\n## Dependencias\n\nNinguna` };
    }) };
    const caspian = await runCaspianContinuously({
      store, backlog, worktrees, signal, legacyIntegrations,
      executable: join(home, ".local/bin/codex"),
      owner: "caspian-local", leaseMs: 900_000, timeoutMs: 180_000, diagnosticTimeoutMs: 60_000,
      scopes: new Map([...scopes].map(([issue, scope]) => [issue, { ...scope, protected: false }])),
      allowWorkers: () => !signal.aborted,
      promptFor: (issue) => {
        const scope = scopes.get(issue);
        if (!scope) throw new Error("Issue fuera del registro.");
        return `${scope.task}\nAlcance permitido: ${scope.paths.join(", ")}. Dejá el diff local para el coordinador. No hagas commits ni push.`;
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
            if (!await stillApproved(issue)) throw new Error("El issue cambió antes del push.");
            return publisherToken;
          },
          classify: async ({ base, sha }) => {
            if (!await stillApproved(issue)) return "unknown";
            const location = attempt.worktree;
            if (git(location, "rev-parse", "HEAD") !== sha || git(location, "rev-parse", "HEAD^") !== base ||
                !worktrees.scopedProgress(issue, location, base, scope.paths)?.hasChanges) return "unknown";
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
if (!configPath || process.argv.length !== 3) {
  console.error("Uso: node tools/orchestrator/src/continuous-run.ts <config-local.json>");
  process.exitCode = 1;
} else {
  const controller = new AbortController();
  const interrupt = () => controller.abort();
  process.on("SIGINT", interrupt);
  process.on("SIGTERM", interrupt);
  try {
    await main(configPath, controller.signal);
  } catch {
    console.error("El coordinador no pudo abrir la configuración, las credenciales o el sandbox local.");
    process.exitCode = 1;
  } finally {
    process.off("SIGINT", interrupt);
    process.off("SIGTERM", interrupt);
  }
}
