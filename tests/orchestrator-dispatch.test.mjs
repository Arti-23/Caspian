import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { readCodexTurn } from "../tools/orchestrator/src/adapters/codex-events.ts";
import { createGithubBacklog } from "../tools/orchestrator/src/adapters/github-backlog.ts";
import { createGitWorktrees } from "../tools/orchestrator/src/adapters/git-worktrees.ts";
import { dispatchReady } from "../tools/orchestrator/src/scheduler/dispatch.ts";
import { dispatchAndExecute } from "../tools/orchestrator/src/scheduler/execute.ts";
import { runCaspianContinuously, runSandboxPilotCycle } from "../tools/orchestrator/src/scheduler/pilot.ts";
import { openExecutionStore } from "../tools/orchestrator/src/state/executions.ts";

function issue(number, depends, rank = 0, state = "open", stateReason = null) {
  const id = number === 1 ? "BOOT-01" : "AUTO-" + String(number).padStart(2, "0");
  return {
    number, state, state_reason: stateReason,
    body: [
      "<!-- caspian-backlog-id: " + id + " -->",
      "Prioridad propuesta: P" + rank,
      "## Dependencias", "", depends, "", "## Alcance", "Datos sintéticos",
    ].join("\n"),
  };
}

function githubBacklog(rows) {
  return createGithubBacklog({
    repository: "Arti-23/caspian-automation-sandbox",
    installationToken: async () => "synthetic",
    request: async (url, options) => {
      assert.match(url, /^https:\/\/api\.github\.com\/repos\/Arti-23\/caspian-automation-sandbox\/issues\?/u);
      assert.equal(options.headers.authorization, "Bearer synthetic");
      assert.equal(options.redirect, "error");
      return Response.json(rows);
    },
  });
}

test("despacha worktrees independientes, respeta dependencias y no relanza más de cuatro intentos", async () => {
  const directory = await mkdtemp(join(tmpdir(), "caspian-dispatch-"));
  const checkout = join(directory, "checkout");
  const worktreeRoot = join(directory, "worktrees");
  await mkdir(checkout);
  await mkdir(worktreeRoot);
  const store = openExecutionStore(join(directory, "state.sqlite"));
  try {
    const git = (args) => execFileSync("git", args, { cwd: checkout, encoding: "utf8", stdio: "pipe" }).trim();
    git(["init", "--quiet"]);
    git(["-c", "user.name=Caspian", "-c", "user.email=test@example.invalid", "commit", "--allow-empty", "--quiet", "-m", "Synthetic"]);
    git(["remote", "add", "origin", "https://github.com/Arti-23/caspian-automation-sandbox"]);
    git(["update-ref", "refs/remotes/origin/develop", git(["rev-parse", "HEAD"])]);
    const worktrees = createGitWorktrees({
      repository: "Arti-23/caspian-automation-sandbox", checkout, worktreeRoot,
    });
    git(["config", "extensions.worktreeConfig", "true"]);
    git(["config", "--worktree", "http.followRedirects", "true"]);
    assert.throws(() => worktrees.refreshDevelop(), /transport overrides/u);
    let requestedTokens = 0;
    const publisher = worktrees.publisher(async () => {
      requestedTokens += 1;
      return "synthetic";
    }, async () => true);
    await assert.rejects(publisher.execute("close-issue", worktrees.developSha()), /forbidden/u);
    assert.equal(requestedTokens, 0);
    await assert.rejects(publisher.execute("push-develop", worktrees.developSha()), /transport overrides/u);
    git(["config", "--worktree", "--unset", "http.followRedirects"]);
    const redirect = "remote.https://github.com/Arti-23/caspian-automation-sandbox.git.url";
    git(["config", "--worktree", redirect, "https://example.invalid/other"]);
    assert.throws(() => worktrees.refreshDevelop(), /transport overrides/u);
    git(["config", "--worktree", "--unset", redirect]);
    const backlog = githubBacklog([
      issue(1, "Ninguna", 0, "closed", "completed"),
      issue(2, "BOOT-01 (#1)"),
      issue(3, "BOOT-01 (#1)"),
      issue(4, "Ninguna", 1),
      issue(5, "AUTO-02 (#2)"),
      issue(6, "No validado", 0),
      issue(7, "Ninguna", 0),
      { ...issue(8, "Ninguna", 0), pull_request: {} },
      issue(9, "Ninguna"),
      issue(10, "OTHER-01 (#1)"),
    ]);
    const boot = [{ issue: 1, backlogId: "BOOT-01" }];
    const scope = (number, paths, dependencies = [], protectedChange = false) => [number, {
      backlogId: "AUTO-" + String(number).padStart(2, "0"), dependencies, paths, protected: protectedChange,
    }];
    const scopes = new Map([
      scope(2, ["apps/web"], boot),
      scope(3, ["apps/web/src"], boot),
      scope(4, ["docs/design"]),
      scope(5, ["packages"], [{ issue: 2, backlogId: "AUTO-02" }]),
      scope(6, ["tools"]),
      scope(7, [".github"], [], true),
      scope(8, ["tests"]),
      scope(9, ["packages/extra"], boot),
      scope(10, ["packages/other"], boot),
    ]);
    const legacyIntegrations = new Map([[1, { backlogId: "BOOT-01", sha: worktrees.developSha() }]]);
    const pilotPath = join(directory, "pilot.sqlite");
    let pilot = openExecutionStore(pilotPath);
    try {
      const launched = [];
      let pauseDuringList = false;
      const cycle = () => runSandboxPilotCycle({
        backlog: { ...backlog, list: async () => {
          const issues = await backlog.list();
          if (pauseDuringList) pilot.setPilotMode("paused");
          return issues;
        } },
        worktrees: { ...worktrees, refreshDevelop: worktrees.developSha }, store: pilot,
        scopes: new Map([[2, { ...scopes.get(2), paths: ["docs/design"] }], [4, scopes.get(4)]]), legacyIntegrations,
        owner: "pilot", leaseMs: 30_000, executable: "synthetic", timeoutMs: 1000, diagnosticTimeoutMs: 1000,
        allowWorkers: () => true, promptFor: String, deliveryFor: () => { throw new Error("No candidate to publish"); },
        run: async ({ args, signal }) => {
          const issueNumber = Number(args.at(-1));
          launched.push(issueNumber);
          if (issueNumber === 2) return { status: "interrupted", reason: "process-error" };
          pilot.setPilotMode("stopped");
          await new Promise((resolve) => signal.addEventListener("abort", resolve, { once: true }));
          return { status: "interrupted", reason: "cancelled" };
        },
      });
      assert.equal((await cycle()).mode, "paused");
      assert.deepEqual(launched, []);
      pauseDuringList = true;
      pilot.setPilotMode("ready");
      assert.equal((await cycle()).mode, "paused");
      assert.deepEqual(pilot.latestAttempts(), []);
      pauseDuringList = false;
      pilot.setPilotMode("ready");
      assert.equal((await cycle()).mode, "paused");
      pilot.close();
      pilot = openExecutionStore(pilotPath);
      assert.equal((await cycle()).mode, "paused");
      assert.deepEqual(launched, [2]);
      pilot.setPilotMode("ready");
      const stop = await cycle();
      assert.equal(stop.mode, "stopped");
      assert.deepEqual(launched, [2, 4]);
      assert.equal(pilot.latestAttempts().find((item) => item.issueId === "4").status, "paused");
      assert.equal(pilot.setPilotMode("ready"), false);
      assert.equal((await cycle()).execution, undefined);
    } finally {
      pilot.close();
    }
    const supervised = openExecutionStore(":memory:");
    try {
      supervised.setPilotMode("ready");
      const outcome = await runSandboxPilotCycle({
        backlog: { repository: backlog.repository, list: backlog.list },
        worktrees: { ...worktrees, refreshDevelop: worktrees.developSha }, store: supervised,
        scopes: new Map([[7, { ...scopes.get(7), paths: ["fixture.txt"], protected: false }]]),
        owner: "supervised", leaseMs: 30_000, executable: "synthetic", timeoutMs: 1000, diagnosticTimeoutMs: 1000,
        allowWorkers: () => true, promptFor: String,
        run: async ({ cwd }) => {
          await writeFile(join(cwd, "fixture.txt"), "synthetic");
          return { status: "exited", exitCode: 0, turn: {
            status: "completed", usage: { inputTokens: 2, cachedInputTokens: 0, outputTokens: 1 },
          } };
        },
      });
      assert.deepEqual(outcome.delivery, []);
      const [candidate] = supervised.latestAttempts();
      assert.equal(candidate.status, "reviewing");
      assert.equal(await readFile(join(candidate.worktree, "fixture.txt"), "utf8"), "synthetic");
    } finally {
      supervised.close();
    }
    const continuous = openExecutionStore(":memory:");
    try {
      continuous.setPilotMode("ready");
      const repository = "arti-23/caspian";
      const launched = [];
      let closed = 0;
      const caspianBacklog = {
        ...backlog, repository, list: async () => [],
        closeCompleted: async () => { closed += 1; },
      };
      const options = {
        backlog: caspianBacklog, store: continuous,
        worktrees: { ...worktrees, repository, refreshDevelop: worktrees.developSha },
        scopes: new Map([7, 9].map((number) => [number, {
          ...scopes.get(number), dependencies: [], paths: ["continuous.txt"], protected: false,
        }])),
        owner: "continuous", leaseMs: 30_000, executable: "synthetic", timeoutMs: 1_000, diagnosticTimeoutMs: 1_000,
        allowWorkers: () => true, promptFor: String,
        deliveryFor: () => { throw new Error("No completed candidate to deliver"); },
        run: async ({ args }) => {
          launched.push(args.at(-1));
          return { status: "exited", exitCode: 0,
            turn: readCodexTurn('{"type":"turn.failed","error":{"message":"usage limit reached (synthetic)"}}', 0) };
        },
      };
      assert.equal(await runCaspianContinuously(options), "idle");
      const base = worktrees.developSha();
      const reconciledIssue = {
        id: "continuous-reconcile", owner: "continuous", issueId: "7", worktree: checkout,
        baseSha: base, now: 1, expires: 100, paths: ["continuous.txt"],
      };
      assert.equal(continuous.acquire(reconciledIssue).kind, "acquired");
      assert.equal(continuous.advance(reconciledIssue.id, reconciledIssue.owner, 2, "reviewing", { headSha: base }), true);
      assert.equal(continuous.advance(reconciledIssue.id, reconciledIssue.owner, 3, "checks", {
        headSha: base, checks: { outcome: "passed", detail: "synthetic local checks" },
      }), true);
      assert.equal(continuous.finish(reconciledIssue.id, reconciledIssue.owner, 4, "merged", { headSha: base }), true);
      assert.equal(await runCaspianContinuously({
        ...options,
        deliveryFor: () => ({
          getGithub: async (path) => path.includes("/jobs?") ? {
            jobs: [{ name: "Caspian checks", head_sha: base, status: "completed", conclusion: "success" }],
          } : {
            workflow_runs: [{ id: 1, path: ".github/workflows/ci.yml", head_sha: base, head_branch: "develop",
              event: "push", status: "completed", conclusion: "success" }],
          },
        }),
      }), "idle");
      assert.equal(closed, 1);
      assert.equal(await runCaspianContinuously({
        ...options, signal: AbortSignal.timeout(1_000),
        deliveryFor: () => ({ getGithub: async () => ({ workflow_runs: [] }) }),
      }), "blocked");
      caspianBacklog.list = githubBacklog([issue(9, "Ninguna"), issue(10, "Ninguna", 1)]).list;
      options.scopes.set(10, { ...scopes.get(10), dependencies: [], paths: ["continuous.txt"], protected: false });
      assert.equal(await runCaspianContinuously(options), "paused");
      assert.equal(continuous.pilotMode(), "paused");
      assert.deepEqual(launched, ["9"]);
      assert.equal(continuous.latestAttempts().find((item) => item.issueId === "9").status, "blocked");
      assert.equal(await runCaspianContinuously(options), "paused");
      assert.deepEqual(launched, ["9"]);
      assert.equal(closed, 1);
    } finally {
      continuous.close();
    }
    const executionStore = openExecutionStore(":memory:");
    try {
      const modes = [];
      const options = {
        backlog, worktrees: { ...worktrees, refreshDevelop: worktrees.developSha },
        store: executionStore, scopes: new Map([[4, scopes.get(4)]]),
        owner: "coordinator", clock: () => 1, leaseMs: 30_000, executable: "synthetic",
        timeoutMs: 1000, diagnosticTimeoutMs: 1000, allowWorkers: () => true,
        promptFor: () => "Implementación sintética",
        run: async ({ args, cwd }) => {
          const mode = args[args.indexOf("--sandbox") + 1];
          assert.equal(args[args.indexOf("--model") + 1], "gpt-6.2-sol");
          assert.ok(args.includes(mode === "workspace-write" ? 'model_reasoning_effort="medium"' : 'model_reasoning_effort="high"'));
          if (mode === "read-only") {
            assert.ok(args.at(-1).includes('"workerTimeoutMs":1000'));
            assert.ok(args.at(-1).includes("Implementación sintética"));
          }
          modes.push(mode);
          if (mode === "workspace-write") {
            await mkdir(join(cwd, "docs", "design"), { recursive: true });
            await writeFile(join(cwd, "docs", "design", "partial.txt"), "avance sintético");
            return { status: "interrupted", reason: "terminated" };
          }
          return { status: "exited", exitCode: 0, turn: {
            status: "completed",
            message: JSON.stringify({ decision: "retry", reason: "recoverable-timeout", evidence: "Informe sintético" }),
            usage: { inputTokens: 2, cachedInputTokens: 0, outputTokens: 1 },
          } };
        },
      };
      const result = await dispatchAndExecute(options);
      const [{ attempt }] = result.assignments;
      assert.deepEqual(modes, ["workspace-write", "read-only"]);
      assert.equal(executionStore.getAttempt(attempt.id).status, "failed");
      assert.throws(() => worktrees.resume(5, attempt.worktree, attempt.baseSha), /outside/u);
      assert.throws(() => worktrees.resume(4, attempt.worktree, "0".repeat(40)), /reconciled/u);
      assert.deepEqual(result.outcomes, [{
        status: "fulfilled", value: { issue: 4, status: "terminated", recorded: true },
      }]);
      const next = await dispatchAndExecute({
        ...options, clock: () => 2,
        run: async ({ args, cwd }) => {
          assert.equal(cwd, attempt.worktree);
          assert.equal(await readFile(join(cwd, "docs", "design", "partial.txt"), "utf8"), "avance sintético");
          assert.match(args.at(-1), /Informe sintético/u);
          return { status: "exited", exitCode: 0, turn: {
            status: "completed", usage: { inputTokens: 2, cachedInputTokens: 0, outputTokens: 1 },
          } };
        },
      });
      const [{ attempt: retried }] = next.assignments;
      assert.equal(retried.number, 2);
      assert.equal(executionStore.getAttempt(retried.id).status, "reviewing");
      await rm(join(retried.worktree, "docs", "design", "partial.txt"));
      worktrees.removeUnused(attempt.worktree, 4, attempt.id);
    } finally {
      executionStore.close();
    }
    const dispatch = (now, adapter = worktrees, state = store, leaseMs = 100) => dispatchReady({
      backlog, worktrees: { ...adapter, refreshDevelop: worktrees.developSha }, store: state, scopes,
      owner: "coordinator-1", clock: typeof now === "function" ? now : () => now, leaseMs, legacyIntegrations,
    });
    for (const evidence of [undefined, new Map([[1, { backlogId: "BOOT-01", sha: "0".repeat(40) }]])]) {
      const blocked = await dispatchReady({
        backlog, worktrees: { ...worktrees, refreshDevelop: worktrees.developSha }, store,
        scopes: new Map([[2, scopes.get(2)]]), legacyIntegrations: evidence,
        owner: "coordinator-1", clock: () => 99, leaseMs: 100,
      });
      assert.deepEqual(blocked, { assignments: [], failures: [] });
    }
    const partial = await dispatch(100, {
      ...worktrees,
      create: (number, id, base) => {
        if (number === 4) throw new Error("No se pudo crear el worktree sintético");
        return worktrees.create(number, id, base);
      },
    });
    assert.deepEqual(partial.failures, [{ issue: 4, stage: "worktree" }]);
    assert.deepEqual(partial.assignments.map(({ issue }) => issue), [2]);
    assert.equal(store.latestAttempts().find((attempt) => attempt.issueId === "4").status, "failed");
    assert.equal(partial.assignments[0].attempt.setupPending, 0);
    const unconfirmed = await dispatch(101, worktrees, {
      ...store,
      markWorktreeReady: () => { throw new Error("Fallo sintético de SQLite"); },
    });
    assert.deepEqual(unconfirmed, { assignments: [], failures: [{ issue: 4, stage: "lease" }] });
    assert.equal(store.latestAttempts().find((attempt) => attempt.issueId === "4").status, "failed");
    let time = 101;
    const expired = await dispatch(() => Math.min(++time, 103), worktrees, store, 1);
    assert.deepEqual(expired, { assignments: [], failures: [{ issue: 4, stage: "lease" }] });
    assert.equal(store.latestAttempts().find((attempt) => attempt.issueId === "4").status, "interrupted");
    const active = [...partial.assignments, ...(await dispatch(104)).assignments];
    assert.deepEqual(active.map(({ issue }) => issue), [2, 4]);
    assert.equal(active[1].attempt.number, 4);
    assert.notEqual(active[0].attempt.worktree, active[1].attempt.worktree);
    assert.deepEqual((await dispatch(110)).assignments, []);
    let current = active[0].attempt;
    for (let attempt = 1; attempt <= 4; attempt += 1) {
      assert.equal(current.number, attempt);
      assert.equal(store.finish(current.id, current.owner, 110 + 10 * attempt, "failed"), true);
      const [next] = (await dispatch(111 + 10 * attempt)).assignments;
      assert.ok(next);
      assert.equal(next.issue, attempt === 4 ? 3 : 2);
      current = next.attempt;
    }
    assert.equal(current.number, 1);
    assert.deepEqual(store.attemptPaths(current.id), ["apps/web/src"]);
    assert.equal(store.finish(active[1].attempt.id, active[1].attempt.owner, 160, "paused"), true);
    const id = "aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa";
    const baseSha = worktrees.developSha();
    const worktree = worktrees.create(9, id, baseSha);
    const independent = openExecutionStore(join(directory, "state.sqlite"));
    try {
      assert.equal(independent.acquire({
        id, issueId: "9", owner: "coordinator-2", worktree, baseSha,
        now: 161, expires: 261, paths: ["APPS/WEB"],
      }).kind, "busy");
      assert.equal(independent.acquire({
        id, issueId: "9", owner: "coordinator-2", worktree, baseSha,
        now: 161, expires: 261,
      }).kind, "busy");
      assert.equal(store.finish(current.id, current.owner, 162, "paused"), true);
      assert.equal(independent.acquire({
        id, issueId: "9", owner: "coordinator-2", worktree, baseSha,
        now: 163, expires: 263,
      }).kind, "acquired");
      assert.equal(store.acquire({
        id: "proof-of-legacy-scope", issueId: "10", owner: "coordinator-1",
        worktree: current.worktree, baseSha, now: 164, expires: 264, paths: ["packages"],
      }).kind, "busy");
      assert.equal(independent.finish(id, "coordinator-2", 165, "paused"), true);
    } finally {
      independent.close();
      worktrees.removeUnused(worktree, 9, id);
    }
  } finally {
    store.close();
    await rm(directory, { recursive: true, force: true });
  }
});
