import type { createGithubBacklog } from "../adapters/github-backlog.ts";
import { readDevelopChecks } from "../adapters/github-checks.ts";
import { finalizePublishedAttempt, publishCheckedAttempt } from "./publish.ts";
import { reviewAndCheckCandidate, storedPassingReview } from "./review.ts";

type Options = Parameters<typeof reviewAndCheckCandidate>[0] &
  Pick<Parameters<typeof publishCheckedAttempt>[0], "installationToken" | "humanApproval" | "classify" | "allowDelivery"> & {
    backlog: ReturnType<typeof createGithubBacklog>;
    getGithub: Parameters<typeof readDevelopChecks>[0];
    workflowFile?: string;
  };

export async function deliverAttempt(options: Options) {
  const { store, worktrees, attemptId, owner, backlog, signal } = options;
  const allowed = () => !signal?.aborted && (options.allowDelivery?.() ?? true);
  if (worktrees.repository !== backlog.repository) throw new Error("Delivery and backlog repositories do not match");
  let attempt = store.getAttempt(attemptId);
  if (attempt?.owner !== owner || !allowed()) return "not-ready";
  if (attempt.status === "reviewing") {
    await reviewAndCheckCandidate(options);
    attempt = store.getAttempt(attemptId);
  }
  if (!allowed() || !attempt?.headSha || attempt.checksOutcome !== "passed") return "not-ready";
  if (attempt.status === "checks" && !worktrees.containsIntegratedCommit(attempt.headSha, worktrees.refreshDevelop())) {
    await publishCheckedAttempt({ ...options, independentReview: storedPassingReview(options) });
  } else if (attempt.status !== "checks" && attempt.status !== "merged") {
    return "not-ready";
  }
  if (!allowed()) return "awaiting-ci";
  const closed = await finalizePublishedAttempt({
    ...options,
    remoteChecks: (repository, sha) => readDevelopChecks(options.getGithub, repository, sha, options.workflowFile),
    closeIssue: backlog.closeCompleted,
  });
  if (closed) return "completed";
  return store.getAttempt(attemptId)?.status === "blocked" ? "blocked" : "awaiting-ci";
}
