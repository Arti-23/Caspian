import assert from "node:assert/strict";
import { test } from "node:test";
import { verifyReleasePromotion } from "../tools/orchestrator/src/scheduler/promotion.ts";

test("la promoción exige autorización, revisión y CI del mismo par de SHAs", async () => {
  const repository = "Arti-23/caspian-automation-sandbox";
  const baseSha = "a".repeat(40);
  const headSha = "b".repeat(40);
  const pullRequest = 3;
  const pr = {
    number: pullRequest, state: "open", draft: false, mergeable_state: "clean",
    head: { ref: "develop", sha: headSha, repo: { full_name: repository } },
    base: { ref: "prod", sha: baseSha, repo: { full_name: repository } },
  };
  let conclusion = "success";
  let nextRead;
  let reads = 0;
  const proof = { repository, pullRequest, baseSha, headSha, reference: "synthetic" };
  const options = {
    repository, pullRequest, workflowFile: "ci.yml", requiredJob: "Caspian checks",
    authorization: proof, review: { ...proof, verdict: "pass", independent: true },
    get: async (path) => {
      if (path.endsWith("/pulls/3")) {
        reads += 1;
        return nextRead?.(reads) ?? pr;
      }
      if (path.includes("/workflows/")) return { workflow_runs: [{
        id: 15, path: ".github/workflows/ci.yml", event: "pull_request", head_sha: headSha,
        status: "completed", conclusion, pull_requests: [{ number: pullRequest, head: { sha: headSha }, base: { sha: baseSha } }],
      }] };
      return { jobs: [{ name: "Caspian checks", status: "completed", conclusion: "success" }] };
    },
  };
  assert.equal((await verifyReleasePromotion(options)).allowed, true);
  assert.deepEqual((await verifyReleasePromotion({
    ...options, authorization: undefined, review: { ...options.review, headSha: "c".repeat(40) },
  })).reasons, ["release-authorization-required", "independent-review-required"]);
  conclusion = "failure";
  assert.deepEqual((await verifyReleasePromotion(options)).reasons, ["required-ci-not-passing"]);
  conclusion = "success";
  reads = 0;
  nextRead = (count) => count === 2 ? { ...pr, head: { ...pr.head, sha: "c".repeat(40) } } : pr;
  assert.deepEqual((await verifyReleasePromotion(options)).reasons, ["stale-candidate"]);
  nextRead = () => ({ ...pr, head: { ...pr.head, ref: "main" } });
  assert.deepEqual((await verifyReleasePromotion(options)).reasons, ["invalid-source"]);
});
