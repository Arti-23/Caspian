import { randomUUID } from "node:crypto";
import type { BacklogIssue, createGithubBacklog } from "../adapters/github-backlog.ts";
import type { createGitWorktrees } from "../adapters/git-worktrees.ts";
import type { openExecutionStore } from "../state/executions.ts";
import { normalizeScope, selectIssues, type ScheduledIssue } from "./select.ts";

type Prerequisite = { issue: number; backlogId: string };
type IssueScope = {
  backlogId: string;
  plannedBase?: string;
  dependencies: readonly Prerequisite[];
  paths: readonly string[];
  protected: boolean;
};
type Store = ReturnType<typeof openExecutionStore>;
type DispatchOptions = {
  backlog: Pick<ReturnType<typeof createGithubBacklog>, "repository" | "list">;
  worktrees: ReturnType<typeof createGitWorktrees>;
  store: Store;
  scopes: ReadonlyMap<number, IssueScope>;
  legacyIntegrations?: ReadonlyMap<number, { backlogId: string; sha: string }>;
  owner: string;
  clock?: () => number;
  leaseMs: number;
  allowAssignments?: () => boolean;
  concurrency?: 1 | 2;
};

type Assignment = {
  issue: number;
  attempt: NonNullable<ReturnType<Store["getAttempt"]>>;
  priorDiagnostic?: string;
};

type DispatchResult = {
  assignments: Assignment[];
  failures: { issue: number; stage: "worktree" | "lease" }[];
};

function recordSetupFailure(store: Store, id: string, owner: string, now: number): boolean {
  const attempt = store.getAttempt(id);
  if (!attempt || attempt.owner !== owner || attempt.ended !== null || attempt.setupPending !== 1) return false;
  if (now >= attempt.expires) {
    // Worktree setup ran synchronously and the attempt was never handed to a worker.
    return store.reconcileStopped(id, now, "Worktree setup stopped before launch", null);
  }
  return store.finish(id, owner, now, "failed", { error: "Worktree setup failed before launch" });
}

export function readDependencies(body: string): Prerequisite[] | undefined {
  const lines = body.split(/\r?\n/u);
  const start = lines.findIndex((line) => line.trim() === "## Dependencias");
  if (start === -1) return undefined;
  const end = lines.findIndex((line, index) => index > start && /^##\s/u.test(line));
  const block = lines.slice(start + 1, end === -1 ? undefined : end).join("\n").trim();
  if (/^(?:—|-|ninguna|sin dependencias)\.?$/iu.test(block)) return [];
  if (!/^(?:[A-Z][A-Z0-9-]*\d\s+\(#[1-9]\d*\)(?:\s*(?:,\s*|\n\s*)|$))+$/u.test(block)) return undefined;
  return [...block.matchAll(/([A-Z][A-Z0-9-]*\d)\s+\(#([1-9]\d*)\)/gu)]
    .map((match) => ({ backlogId: match[1]!, issue: Number(match[2]) }));
}

function backlogId(body: string): string | undefined {
  const markers = [...body.matchAll(/^<!-- caspian-backlog-id: ([A-Z][A-Z0-9-]+) -->$/gmu)];
  return markers.length === 1 ? markers[0]?.[1] : undefined;
}

function priority(body: string): number | undefined {
  const value = /^Prioridad propuesta:\s*P([0-9])\b/mu.exec(body)?.[1];
  return value === undefined ? undefined : 9 - Number(value);
}

function stateFor(issue: BacklogIssue, latest: ReturnType<Store["getAttempt"]>, actionable: boolean, integrated: boolean): ScheduledIssue["state"] {
  if (latest && latest.ended === null) return latest.status as "running" | "reviewing" | "checks";
  if (issue.state === "closed") return integrated ? "merged" : "blocked";
  if (latest?.status === "merged") return "blocked";
  if (latest?.status === "blocked" || latest?.status === "paused") return latest.status;
  return actionable ? "ready" : "proposed";
}

export async function dispatchReady(options: DispatchOptions): Promise<DispatchResult> {
  if (options.backlog.repository !== options.worktrees.repository) {
    throw new Error("The backlog and worktrees must use the same authorized repository");
  }
  if (!Number.isSafeInteger(options.leaseMs) || options.leaseMs < 1 || !options.owner.trim()) {
    throw new RangeError("Invalid coordinator lease parameters");
  }
  const clock = options.clock ?? Date.now;

  const remote = await options.backlog.list();
  if (new Set(remote.map((issue) => issue.number)).size !== remote.length) {
    throw new Error("GitHub returned duplicate issues; refresh the backlog before dispatch");
  }

  const attempts = options.store.latestAttempts();
  const latest = new Map(attempts.map((attempt) => [attempt.issueId, attempt]));
  const remoteIdentities = new Map(remote.map((issue) => [issue.number, backlogId(issue.body)]));
  let base: string | undefined;
  const integrated = (issue: BacklogIssue, attempt: ReturnType<Store["getAttempt"]>): boolean => {
    if (issue.state !== "closed" || issue.stateReason !== "completed") return false;
    const legacy = options.legacyIntegrations?.get(issue.number);
    const identity = remoteIdentities.get(issue.number);
    const scope = options.scopes.get(issue.number);
    const sha = attempt
      ? attempt.status === "merged" && identity === scope?.backlogId && attempt.headSha
      : legacy && legacy.backlogId === identity && legacy.sha;
    return Boolean(sha && options.worktrees.containsIntegratedCommit(sha, base ??= options.worktrees.refreshDevelop()));
  };
  const issues: ScheduledIssue[] = remote.map((issue) => {
    const id = String(issue.number);
    const attempt = latest.get(id);
    const scope = options.scopes.get(issue.number);
    const dependsOn = readDependencies(issue.body);
    const rank = priority(issue.body);
    const known = scope !== undefined && remoteIdentities.get(issue.number) === scope.backlogId;
    const approvedDependencies = new Map(scope?.dependencies.map((dependency) => [dependency.issue, dependency.backlogId]));
    const dependenciesMatch = dependsOn !== undefined &&
      new Set(dependsOn.map((dependency) => dependency.issue)).size === dependsOn.length &&
      dependsOn.length === approvedDependencies.size &&
      dependsOn.every((dependency) => approvedDependencies.get(dependency.issue) === dependency.backlogId &&
        remoteIdentities.get(dependency.issue) === dependency.backlogId);
    return {
      id,
      state: stateFor(issue, attempt, known && dependenciesMatch && rank !== undefined, integrated(issue, attempt)),
      dependencies: (dependsOn ?? []).map((dependency) => String(dependency.issue)),
      priority: rank ?? 0,
      paths: attempt && attempt.ended === null ? options.store.attemptPaths(attempt.id) : scope?.paths ?? [],
      protected: scope?.protected ?? true,
      attempts: attempt?.number ?? 0,
    };
  });

  const remoteIds = new Set(issues.map((issue) => issue.id));
  for (const attempt of attempts) {
    if (attempt.ended !== null || remoteIds.has(attempt.issueId)) continue;
    issues.push({
      id: attempt.issueId, state: "running", priority: 0, dependencies: [],
      paths: options.store.attemptPaths(attempt.id), protected: true, attempts: attempt.number,
    });
  }

  const selected = selectIssues(issues, options.concurrency);
  const output: DispatchResult = { assignments: [], failures: [] };
  const allowed = () => options.allowAssignments?.() ?? true;
  if (!selected.length || !allowed()) return output;
  base ??= options.worktrees.refreshDevelop();
  for (const issueId of selected) {
    if (!allowed()) break;
    const issue = Number(issueId);
    const scope = options.scopes.get(issue)!;
    if (scope.plannedBase && scope.plannedBase !== base) continue;
    const id = randomUUID();
    const previous = latest.get(issueId);
    const diagnostic = previous?.status === "failed" && options.store.getTimeoutDiagnostic(previous.id);
    let resumed: string | undefined;
    if (previous && diagnostic) {
      try {
        if (previous.baseSha !== base || JSON.stringify(options.store.attemptPaths(previous.id)) !==
          JSON.stringify([...new Set(normalizeScope(scope.paths))].sort())) {
          throw new Error("Previous attempt base or scope changed");
        }
        resumed = options.worktrees.resume(issue, previous.worktree, base);
      } catch {
        options.store.blockUnrecoverableRetry(previous.id, "Preserved worktree requires reconciliation before retry");
        output.failures.push({ issue, stage: "worktree" });
        continue;
      }
    }
    let result: ReturnType<Store["acquire"]> | undefined;
    if (!allowed()) break;
    try {
      const now = clock();
      result = options.store.acquire({
        id, issueId, owner: options.owner, worktree: resumed ?? options.worktrees.plannedPath(issue, id), baseSha: base,
        now, expires: now + options.leaseMs, paths: scope.paths, pendingWorktree: !resumed,
        previousAttemptId: resumed ? previous?.id : undefined,
      });
    } catch {
      output.failures.push({ issue, stage: "lease" });
    }
    if (result?.kind !== "acquired") continue;
    if (resumed && diagnostic) {
      output.assignments.push({ issue, attempt: result.attempt, priorDiagnostic: diagnostic.message });
      continue;
    }
    let worktree: string;
    try {
      worktree = options.worktrees.create(issue, id, base);
    } catch {
      output.failures.push({ issue, stage: "worktree" });
      try {
        if (!recordSetupFailure(options.store, id, options.owner, clock())) {
          output.failures.push({ issue, stage: "lease" });
        }
      } catch {
        output.failures.push({ issue, stage: "lease" });
      }
      continue;
    }
    try {
      options.store.markWorktreeReady(id, options.owner, clock(), worktree);
    } catch {
      // Re-read the durable state before deciding whether the write committed.
    }
    try {
      const attempt = options.store.getAttempt(id);
      const now = clock();
      if (attempt?.owner === options.owner && attempt.ended === null && now < attempt.expires) {
        if (attempt.setupPending === 0) {
          output.assignments.push({ issue, attempt });
          continue;
        }
      }
      recordSetupFailure(options.store, id, options.owner, now);
    } catch {
      // Recovery keeps the lease if the durable result cannot be verified.
    }
    output.failures.push({ issue, stage: "lease" });
  }
  return output;
}
