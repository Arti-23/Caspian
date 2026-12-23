import type { createGitWorktrees } from "../adapters/git-worktrees.ts";
import type { openExecutionStore } from "../state/executions.ts";

type Worktrees = ReturnType<typeof createGitWorktrees>;
type Store = ReturnType<typeof openExecutionStore>;
type Candidate = { repository: string; issue: string; base: string; sha: string };
const repositoryWithStandingDevelopAuthorization = "arti-23/caspian";
type Approval = Candidate & { reference: string };
export type Review = Approval & { verdict: "pass" | "changes-required"; independent: boolean };

type Options = {
  store: Store;
  worktrees: Worktrees;
  attemptId: string;
  owner: string;
  installationToken: () => Promise<string>;
  // Trusted coordinator inputs. Classification covers every commit entering develop.
  classify: (candidate: Candidate) => Promise<"routine" | "protected" | "unknown">;
  humanApproval?: Approval;
  independentReview?: Review;
  signal?: AbortSignal;
  allowDelivery?: () => boolean;
  clock?: () => number;
};

export async function publishCheckedAttempt(options: Options): Promise<string> {
  const { store, worktrees, attemptId, owner, installationToken } = options;
  const now = options.clock ?? Date.now;
  const attempt = store.getAttempt(attemptId);
  if (!attempt?.headSha) throw new Error("Publication requires a pinned candidate commit");
  const candidate = {
    repository: worktrees.repository, issue: attempt.issueId, base: attempt.baseSha, sha: attempt.headSha,
  };
  const eligible = () => {
    const latest = store.getAttempt(attemptId);
    return !options.signal?.aborted && (options.allowDelivery?.() ?? true) &&
      latest?.owner === owner && latest.status === "checks" && latest.ended === null &&
      latest.expires > now() && latest.setupPending === 0 && latest.baseSha === candidate.base &&
      latest.headSha === candidate.sha && latest.checksOutcome === "passed" && Boolean(latest.checks?.trim());
  };
  if (!eligible()) throw new Error("Publication requires a current lease and passing checks for the candidate");

  const matchesCandidate = (evidence: Approval | undefined) => Boolean(evidence?.reference.trim() &&
    evidence.repository.toLowerCase() === candidate.repository && evidence.issue === candidate.issue &&
    evidence.base === candidate.base && evidence.sha === candidate.sha);
  const publisher = worktrees.publisher(installationToken, async (repository, sha, base) => {
    if (repository.toLowerCase() !== candidate.repository || sha !== candidate.sha ||
      (base !== candidate.base && base !== candidate.sha) || !eligible()) return false;
    const classification = await options.classify(candidate);
    if (!eligible() || classification === "unknown") return false;
    if (classification === "routine") return true;
    const review = options.independentReview;
    return classification === "protected" && review?.verdict === "pass" && review.independent &&
      matchesCandidate(review) && store.getAttempt(attemptId)?.review === review.reference &&
      (candidate.repository === repositoryWithStandingDevelopAuthorization || matchesCandidate(options.humanApproval));
  }, eligible);
  await publisher.execute("push-develop", candidate.sha);
  // Remote CI and issue closure happen after the exact candidate is integrated.
  return candidate.sha;
}

type FinalizeOptions = Pick<Options, "store" | "worktrees" | "attemptId" | "owner" | "clock" | "signal" | "allowDelivery"> & {
  remoteChecks: (repository: string, sha: string) => Promise<"passed" | "pending" | "failed">;
  // The Backlog adapter must treat closing an already-completed issue as a no-op.
  closeIssue: (repository: string, issue: string, sha: string, allowed: () => boolean) => Promise<void>;
};

export async function finalizePublishedAttempt(options: FinalizeOptions): Promise<boolean> {
  const { store, worktrees, attemptId, owner } = options;
  const allowed = () => !options.signal?.aborted && (options.allowDelivery?.() ?? true);
  if (!allowed()) return false;
  const attempt = store.getAttempt(attemptId);
  if (!attempt?.headSha || attempt.owner !== owner || attempt.checksOutcome !== "passed" ||
    (attempt.status !== "checks" && attempt.status !== "merged")) return false;
  const sha = attempt.headSha;
  const checks = await options.remoteChecks(worktrees.repository, sha);
  if (checks === "pending" || !worktrees.containsIntegratedCommit(sha, worktrees.refreshDevelop()) || !allowed()) return false;
  if (checks === "failed") {
    if (attempt.status === "checks") store.finish(attemptId, owner, (options.clock ?? Date.now)(), "blocked", {
      headSha: sha, error: "Remote CI failed for the published candidate",
    });
    return false;
  }
  if (attempt.status !== "merged" &&
    !store.finish(attemptId, owner, (options.clock ?? Date.now)(), "merged", { headSha: sha })) return false;
  if (!allowed()) return false;
  await options.closeIssue(worktrees.repository, attempt.issueId, sha, allowed);
  return true;
}
