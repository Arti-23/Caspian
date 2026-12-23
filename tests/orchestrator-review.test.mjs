import assert from "node:assert/strict";
import { test } from "node:test";
import { reviewAndCheckCandidate, reviewCandidate } from "../tools/orchestrator/src/scheduler/review.ts";
import { openExecutionStore } from "../tools/orchestrator/src/state/executions.ts";

test("la revisión ejecuta una sesión de solo lectura y fija el resultado al candidato exacto", async () => {
  const store = openExecutionStore(":memory:");
  try {
    const repo = "arti-23/caspian-automation-sandbox";
    const owner = "coordinator";
    const base = "a".repeat(40);
    const candidate = "b".repeat(40);
    let calls = 0;
    for (const [index, scenario] of ["pass", "changes-required", "moved"].entries()) {
      let head = candidate;
      const acquired = store.acquire({
        id: scenario, owner, issueId: String(9 + index), worktree: process.cwd(), baseSha: base,
        now: 1, expires: 30_000, paths: ["tools"],
      });
      assert.equal(acquired.kind, "acquired");
      assert.equal(store.advance(scenario, owner, 2, "reviewing"), true);
      const options = {
        store, attemptId: scenario, owner, timeoutMs: 1_000, allowReviewer: () => true,
        clock: () => 3, acceptanceCriteria: "Criterio sintético", executable: "synthetic",
        worktrees: { repository: repo, refreshDevelop: () => base, cleanReviewHead: () => head },
        runChecks: async (reviewed) => {
          assert.equal(scenario, "pass");
          assert.equal(reviewed.sha, candidate);
          return { outcome: "passed", detail: "Synthetic checks for exact SHA" };
        },
        run: async ({ args }) => {
          calls += 1;
          assert.equal(args[args.indexOf("--sandbox") + 1], "read-only");
          assert.match(args.at(-1), new RegExp(candidate, "u"));
          if (scenario === "moved") head = "c".repeat(40);
          return { status: "exited", exitCode: 0, turn: {
            status: "completed", usage: { inputTokens: 2, cachedInputTokens: 0, outputTokens: 1 },
            message: JSON.stringify({ verdict: scenario === "moved" ? "pass" : scenario, summary: "Revisión sintética" }),
          } };
        },
      };
      const [result, duplicate] = await Promise.all([
        scenario === "pass" ? reviewAndCheckCandidate(options) : reviewCandidate(options),
        reviewCandidate(options),
      ]);
      const review = scenario === "pass" ? result.review : result;
      assert.equal(duplicate, undefined);
      if (scenario === "moved") assert.equal(review, undefined);
      else {
        assert.equal(review.verdict, scenario);
        assert.equal(review.sha, candidate);
        assert.equal(review.reference, store.getAttempt(scenario).review);
      }
      if (scenario === "pass") {
        assert.equal(store.getAttempt(scenario).status, "checks");
        assert.equal(store.getAttempt(scenario).checksOutcome, "passed");
        assert.equal(store.finish(scenario, owner, 4, "failed"), true);
      }
      else assert.equal(store.getAttempt(scenario).status, "blocked");
    }
    assert.equal(calls, 3);
    const id = "unverified-check";
    assert.equal(store.acquire({
      id, owner, issueId: "12", worktree: process.cwd(), baseSha: base,
      now: 1, expires: 30_000, paths: ["tools"],
    }).kind, "acquired");
    assert.equal(store.advance(id, owner, 2, "reviewing", {
      headSha: candidate, review: '{"verdict":"pass","summary":"Persisted review"}',
    }), true);
    let launches = 0;
    const checksOptions = {
      store, owner, attemptId: id, timeoutMs: 1_000, allowReviewer: () => true, clock: () => 3,
      worktrees: { repository: repo, refreshDevelop: () => base, cleanReviewHead: () => candidate },
      runChecks: async () => { launches += 1; return { outcome: "stop-unverified" }; },
    };
    await Promise.all([reviewAndCheckCandidate(checksOptions), reviewAndCheckCandidate(checksOptions)]);
    await reviewAndCheckCandidate(checksOptions);
    assert.equal(launches, 1);
    assert.equal(store.getAttempt(id).ended, null);
    assert.match(store.getAttempt(id).error, /could not be verified/u);
  } finally {
    store.close();
  }
});
