import { setTimeout as wait } from "node:timers/promises";
import { deliverAttempt } from "./deliver.ts";
import { dispatchAndExecute } from "./execute.ts";

type ExecutionOptions = Parameters<typeof dispatchAndExecute>[0];
type DeliveryOptions = Parameters<typeof deliverAttempt>[0];
type DeliveryCycleOptions = ExecutionOptions & {
  backlog: DeliveryOptions["backlog"];
  deliveryFor: (issue: number) => Pick<DeliveryOptions,
    "acceptanceCriteria" | "runChecks" | "checkTimeoutMs" | "installationToken" |
    "classify" | "humanApproval" | "getGithub" | "workflowFile">;
};
type Options = DeliveryCycleOptions | (ExecutionOptions & { deliveryFor?: undefined });

async function runCycle(options: Options, authorizedRepository: string, reconciled = new Set<string>()) {
  const { store, worktrees, backlog, owner } = options;
  if (worktrees.repository !== authorizedRepository || backlog.repository !== authorizedRepository) {
    throw new Error("The backlog and checkout must match the authorized repository");
  }
  const controller = new AbortController();
  const signal = options.signal ? AbortSignal.any([controller.signal, options.signal]) : controller.signal;
  const allowed = () => !signal.aborted && store.pilotMode() === "ready" && options.allowWorkers();
  const run: typeof runCodexProcess = async (invocation, settings) => {
    const result = await (options.run ?? runCodexProcess)(invocation, settings);
    if (result.status === "exited" && (result.exitCode !== 0 || result.turn.status !== "completed")) {
      store.setPilotMode("paused", "Codex exit needs classification before further admission");
    }
    if (result.status === "interrupted" && (result.reason === "process-error" || result.reason === "stop-unverified")) {
      store.setPilotMode("paused", "Codex process or containment could not be verified");
    }
    return result;
  };
  if (!allowed()) return { mode: store.pilotMode(), execution: undefined, delivery: [] };
  const monitor = setInterval(() => {
    if (store.pilotMode() === "stopped") controller.abort();
  }, 100);
  const delivery: { issue: number; outcome: string }[] = [];
  const clock = options.clock ?? Date.now;
  try {
    const execution = await dispatchAndExecute({ ...options, allowWorkers: allowed, signal, run });
    if (!options.deliveryFor) return { mode: store.pilotMode(), execution, delivery };
    for (const attempt of store.latestAttempts()) {
      if (!allowed()) break;
      const issue = Number(attempt.issueId);
      if (reconciled.has(attempt.id) || attempt.owner !== owner || !options.scopes.has(issue) ||
        (attempt.status !== "reviewing" && attempt.status !== "checks" && attempt.status !== "merged") ||
        (attempt.ended === null && attempt.expires <= clock())) continue;
      try {
        const outcome = await deliverAttempt({
          ...options.deliveryFor(issue), store, worktrees, backlog: options.backlog, attemptId: attempt.id, owner,
          executable: options.executable, timeoutMs: options.timeoutMs, allowReviewer: allowed, allowDelivery: allowed,
          signal, clock, run,
        });
        if (outcome === "completed") reconciled.add(attempt.id);
        delivery.push({ issue, outcome });
      } catch {
        delivery.push({ issue, outcome: "delivery-failed" });
      }
    }
    return { mode: store.pilotMode(), execution, delivery };
  } finally {
    clearInterval(monitor);
  }
}
import { runCodexProcess } from "../adapters/codex-process.ts";

export function runSandboxPilotCycle(options: Options) {
  return runCycle(options, "arti-23/caspian-automation-sandbox");
}

export async function runCaspianContinuously(options: DeliveryCycleOptions) {
  const { store, signal } = options;
  const reconciled = new Set<string>();
  for (;;) {
    const cycle = await runCycle(options, "arti-23/caspian", reconciled);
    if (signal?.aborted) return "cancelled";
    if (cycle.mode !== "ready") return cycle.mode;
    if (!options.allowWorkers()) return "not-admitted";

    const awaiting = new Set(cycle.delivery.filter(({ outcome }) => outcome === "awaiting-ci").map(({ issue }) => issue));
    const now = (options.clock ?? Date.now)();
    if (awaiting.size && store.latestAttempts().some((attempt) => awaiting.has(Number(attempt.issueId)) &&
      attempt.status === "checks" && attempt.ended === null && attempt.expires > now)) {
      try {
        await wait(5_000, undefined, { signal });
      } catch (error) {
        if (signal?.aborted) return "cancelled";
        throw error;
      }
      continue;
    }

    if (!cycle.execution?.assignments.length && !cycle.delivery.some(({ outcome }) => outcome === "completed")) {
      const unfinished = store.latestAttempts().some((attempt) =>
        options.scopes.has(Number(attempt.issueId)) &&
        (attempt.ended === null || ["blocked", "failed", "paused", "interrupted"].includes(attempt.status)));
      return cycle.delivery.length || cycle.execution?.failures.length || unfinished ? "blocked" : "idle";
    }
  }
}
