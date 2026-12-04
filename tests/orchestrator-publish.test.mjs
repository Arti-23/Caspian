import assert from "node:assert/strict";
import { test } from "node:test";
import { finalizePublishedAttempt, publishCheckedAttempt } from "../tools/orchestrator/src/scheduler/publish.ts";
import { openExecutionStore } from "../tools/orchestrator/src/state/executions.ts";

test("la publicación protegida exige el SHA aprobado, la base vigente, la revisión y los checks", async () => {
  const store = openExecutionStore(":memory:");
  try {
    const repository = "arti-23/caspian-automation-sandbox";
    const base = "a".repeat(40);
    const sha = "b".repeat(40);
    const id = "publish-test";
    const owner = "coordinator";
    let currentBase = base;
    let tokenRequests = 0;
    const options = {
      store, attemptId: id, owner, clock: () => 3,
      worktrees: {
        repository,
        publisher: (token, validate) => ({
          execute: async (operation, head) => {
            assert.equal(operation, "push-develop");
            if (!await validate(repository, head, currentBase)) throw new Error("Publisher denied candidate");
            await token();
          },
        }),
      },
      installationToken: async () => { tokenRequests += 1; return "synthetic"; },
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
      ...closure, closeIssue: async (...args) => { closed.push(args); },
    }), true);
    assert.deepEqual(closed, [[repository, "9", sha]]);
  } finally {
    store.close();
  }
});
