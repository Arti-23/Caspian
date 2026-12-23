import assert from "node:assert/strict";
import { test } from "node:test";
import { createGithubPublisher } from "../tools/orchestrator/src/adapters/github-publisher.ts";

test("Publisher rechaza mutaciones de issues antes de solicitar credenciales o usar el transporte", async () => {
  const calls = [];
  const repository = "Arti-23/caspian-automation-sandbox";
  const head = "a".repeat(40);
  const publisher = createGithubPublisher({
    repository,
    isValidatedAdvance: async (...args) => {
      calls.push(["validate", ...args]);
      return args[1] === head;
    },
    installationToken: async () => {
      calls.push(["token"]);
      return "synthetic";
    },
    push: async (...args) => { calls.push(["push", ...args]); },
  });

  for (const operation of ["create-issue", "edit-issue", "close-issue", "push-prod", "force-push-develop"]) {
    await assert.rejects(publisher.execute(operation, head), /forbidden/u);
  }
  await assert.rejects(publisher.execute("push-develop", "+HEAD"), /validated/u);
  assert.deepEqual(calls, []);

  const stale = "b".repeat(40);
  await assert.rejects(publisher.execute("push-develop", stale), /validated/u);
  assert.deepEqual(calls, [["validate", repository, stale]]);

  await publisher.execute("push-develop", head);
  assert.deepEqual(calls.slice(1), [
    ["validate", repository, head],
    ["token"],
    ["push", repository, head + ":refs/heads/develop", "synthetic"],
  ]);
});
