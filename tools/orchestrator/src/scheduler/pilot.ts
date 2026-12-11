import { deliverAttempt } from "./deliver.ts";
import { dispatchAndExecute } from "./execute.ts";

type ExecutionOptions = Parameters<typeof dispatchAndExecute>[0];
type DeliveryOptions = Parameters<typeof deliverAttempt>[0];
type Options = ExecutionOptions & ({
  backlog: DeliveryOptions["backlog"];
  deliveryFor: (issue: number) => Pick<DeliveryOptions,
    "acceptanceCriteria" | "runChecks" | "checkTimeoutMs" | "installationToken" |
    "classify" | "humanApproval" | "getGithub" | "workflowFile">;
} | { deliveryFor?: undefined });

export async function runSandboxPilotCycle(options: Options) {
  const { store, worktrees, backlog, owner } = options;
  if (worktrees.repository !== "arti-23/caspian-automation-sandbox" || backlog.repository !== worktrees.repository) {
    throw new Error("Pilot must use the authorized sandbox repository");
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
      if (attempt.owner !== owner || !options.scopes.has(issue) ||
        (attempt.status !== "reviewing" && attempt.status !== "checks" && attempt.status !== "merged") ||
        (attempt.ended === null && attempt.expires <= clock())) continue;
      try {
        const outcome = await deliverAttempt({
          ...options.deliveryFor(issue), store, worktrees, backlog: options.backlog, attemptId: attempt.id, owner,
          executable: options.executable, timeoutMs: options.timeoutMs, allowReviewer: allowed, allowDelivery: allowed,
          signal, clock, run,
        });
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
