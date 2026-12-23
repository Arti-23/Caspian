import assert from "node:assert/strict";
import { test } from "node:test";
import { createGithubBacklog } from "../tools/orchestrator/src/adapters/github-backlog.ts";
import { finalizePublishedAttempt, publishCheckedAttempt } from "../tools/orchestrator/src/scheduler/publish.ts";
import { openExecutionStore } from "../tools/orchestrator/src/state/executions.ts";

test("la publicación protegida exige el SHA aprobado, la base vigente, la revisión y los checks", async () => {
  const store = openExecutionStore(":memory:");
  try {
    let repository = "arti-23/caspian-automation-sandbox";
    const base = "a".repeat(40);
    const sha = "b".repeat(40);
    const id = "publish-test";
    const owner = "coordinator";
    let currentBase = base;
    let tokenRequests = 0;
    let clock = 3;
    let expireDuringToken = false;
    let pauseDuringToken = false;
    const options = {
      store, attemptId: id, owner, clock: () => clock,
      allowDelivery: () => store.pilotMode() === "ready",
      worktrees: {
        repository,
        publisher: (token, validate, stillAuthorized) => ({
          execute: async (operation, head) => {
            assert.equal(operation, "push-develop");
            if (!await validate(repository, head, currentBase)) throw new Error("Publisher denied candidate");
            await token();
            if (!stillAuthorized()) throw new Error("Publication authorization expired");
          },
        }),
      },
      installationToken: async () => {
        tokenRequests += 1;
        if (expireDuringToken) clock = 100;
        if (pauseDuringToken) store.setPilotMode("paused");
        return "synthetic";
      },
      classify: async () => "protected",
      humanApproval: { repository, issue: "9", base, sha, reference: "synthetic-approval" },
      independentReview: {
        repository, issue: "9", base, sha, reference: "synthetic independent pass", verdict: "pass", independent: true,
      },
    };
    const lease = store.acquire({
      id, owner, issueId: "9", worktree: process.cwd(), baseSha: base,
      now: 1, expires: 100, paths: ["tools"],
    });
    assert.equal(lease.kind, "acquired");
    store.setPilotMode("ready");
    const check = (outcome, review) => store.advance(id, owner, 2, "checks", {
      headSha: sha, checks: { outcome, detail: "synthetic checks" }, review,
    });
    assert.equal(check("failed"), true);
    await assert.rejects(publishCheckedAttempt(options), /passing checks/u);
    assert.equal(check("passed"), true);
    await assert.rejects(publishCheckedAttempt(options), /denied/u);
    assert.equal(check("passed", "synthetic independent pass"), true);
    await assert.rejects(publishCheckedAttempt({
      ...options, independentReview: { ...options.independentReview, verdict: "changes-required" },
    }), /denied/u);
    await assert.rejects(publishCheckedAttempt({ ...options, humanApproval: undefined }), /denied/u);
    await assert.rejects(publishCheckedAttempt({
      ...options, humanApproval: { ...options.humanApproval, sha: "c".repeat(40) },
    }), /denied/u);
    currentBase = "d".repeat(40);
    await assert.rejects(publishCheckedAttempt(options), /denied/u);
    assert.equal(tokenRequests, 0);
    currentBase = base;
    assert.equal(await publishCheckedAttempt(options), sha);
    assert.equal(tokenRequests, 1);
    const sandboxRepository = repository;
    repository = "arti-23/caspian";
    const caspian = {
      ...options,
      humanApproval: undefined,
      worktrees: { ...options.worktrees, repository },
      independentReview: { ...options.independentReview, repository },
    };
    await assert.rejects(publishCheckedAttempt({ ...caspian, independentReview: undefined }), /denied/u);
    await assert.rejects(publishCheckedAttempt({
      ...caspian, independentReview: { ...caspian.independentReview, sha: "c".repeat(40) },
    }), /denied/u);
    await assert.rejects(publishCheckedAttempt({ ...caspian, classify: async () => "unknown" }), /denied/u);
    assert.equal(await publishCheckedAttempt(caspian), sha);
    repository = sandboxRepository;
    expireDuringToken = true;
    await assert.rejects(publishCheckedAttempt(options), /authorization expired/u);
    clock = 3;
    expireDuringToken = false;
    pauseDuringToken = true;
    await assert.rejects(publishCheckedAttempt(options), /authorization expired/u);
    store.setPilotMode("ready");
    assert.equal(store.getAttempt(id).status, "checks");
    let remoteChecks = "pending";
    let remoteHead = base;
    const closure = {
      ...options, remoteChecks: async (repo, head) => {
        assert.equal(repo, repository);
        assert.equal(head, sha);
        return remoteChecks;
      },
      worktrees: {
        ...options.worktrees, refreshDevelop: () => remoteHead,
        containsIntegratedCommit: (head, ref) => head === ref,
      },
      closeIssue: async () => { throw new Error("Synthetic closure interrupted"); },
    };
    assert.equal(await finalizePublishedAttempt(closure), false);
    remoteChecks = "passed";
    assert.equal(await finalizePublishedAttempt(closure), false);
    remoteHead = sha;
    await assert.rejects(finalizePublishedAttempt(closure), /closure interrupted/u);
    assert.equal(store.getAttempt(id).status, "merged");
    const closed = [];
    assert.equal(await finalizePublishedAttempt({
      ...closure, closeIssue: async (repo, issue, head, allowed) => {
        assert.equal(allowed(), true);
        closed.push([repo, issue, head]);
      },
    }), true);
    assert.deepEqual(closed, [[repository, "9", sha]]);
  } finally {
    store.close();
  }
});

test("Backlog cierra únicamente el issue autorizado y repetir el cierre es inocuo", async () => {
  const repository = "Arti-23/caspian-automation-sandbox";
  const methods = [];
  let state = "open";
  let allow = true;
  let pauseDuringLookup = false;
  const backlog = createGithubBacklog({
    repository, installationToken: async () => "synthetic",
    request: async (url, options) => {
      assert.equal(url, "https://api.github.com/repos/" + repository + "/issues/8");
      methods.push(options.method ?? "GET");
      if (pauseDuringLookup) allow = false;
      if (options.method === "PATCH") {
        assert.deepEqual(JSON.parse(options.body), { state: "closed", state_reason: "completed" });
        state = "closed";
      }
      return Response.json({ number: 8, state, state_reason: state === "closed" ? "completed" : null });
    },
  });
  const sha = "a".repeat(40);
  await assert.rejects(backlog.closeCompleted("Other/Repo", "8", sha), /authorized/u);
  pauseDuringLookup = true;
  await assert.rejects(backlog.closeCompleted(repository, "8", sha, () => allow), /paused/u);
  assert.deepEqual(methods, ["GET"]);
  pauseDuringLookup = false;
  await backlog.closeCompleted(repository, "8", sha);
  await backlog.closeCompleted(repository, "8", sha);
  assert.deepEqual(methods, ["GET", "GET", "PATCH", "GET"]);
});
