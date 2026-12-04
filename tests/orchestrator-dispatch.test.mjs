import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdir, mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { createGithubBacklog } from "../tools/orchestrator/src/adapters/github-backlog.ts";
import { createGitWorktrees } from "../tools/orchestrator/src/adapters/git-worktrees.ts";
import { dispatchReady } from "../tools/orchestrator/src/scheduler/dispatch.ts";
import { openExecutionStore } from "../tools/orchestrator/src/state/executions.ts";

function issue(number, depends, rank = 0, state = "open", stateReason = null) {
  return {
    number, state, state_reason: stateReason,
    body: [
      "<!-- caspian-backlog-id: AUTO-" + number + " -->",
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
    const backlog = githubBacklog([
      issue(1, "Ninguna", 0, "closed", "completed"),
      issue(2, "BOOT-01 (#1)"),
      issue(3, "BOOT-01 (#1)"),
      issue(4, "Ninguna", 1),
      issue(5, "AUTO-02 (#2)"),
      issue(6, "No validado", 0),
      issue(7, "Ninguna", 0),
      { ...issue(8, "Ninguna", 0), pull_request: {} },
    ]);
    const scopes = new Map([
      [2, { paths: ["apps/web"], protected: false }],
      [3, { paths: ["apps/web/src"], protected: false }],
      [4, { paths: ["docs/design"], protected: false }],
      [5, { paths: ["packages"], protected: false }],
      [6, { paths: ["tools"], protected: false }],
      [7, { paths: [".github"], protected: true }],
      [8, { paths: ["tests"], protected: false }],
    ]);
    const dispatch = (now, adapter = worktrees) => dispatchReady({
      backlog, worktrees: { ...adapter, refreshDevelop: worktrees.developSha }, store, scopes,
      owner: "coordinator-1", clock: () => now, leaseMs: 100,
    });
    const partial = await dispatch(100, {
      ...worktrees,
      create: (number, id, base) => {
        if (number === 4) throw new Error("No se pudo crear el worktree sintético");
        return worktrees.create(number, id, base);
      },
    });
    assert.deepEqual(partial.failures, [{ issue: 4, stage: "worktree" }]);
    assert.deepEqual(partial.assignments.map(({ issue }) => issue), [2]);
    const active = [...partial.assignments, ...(await dispatch(101)).assignments];
    assert.deepEqual(active.map(({ issue }) => issue), [2, 4]);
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
    } finally {
      independent.close();
      worktrees.removeUnused(worktree, 9, id);
    }
  } finally {
    store.close();
    await rm(directory, { recursive: true, force: true });
  }
});
