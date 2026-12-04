import { runCodexProcess } from "../adapters/codex-process.ts";
import { runRoutedCodex } from "../model-routing.ts";
import { dispatchReady } from "./dispatch.ts";
import { handleInterruption } from "./interruptions.ts";

type DispatchOptions = Parameters<typeof dispatchReady>[0];
type ExecutionOptions = DispatchOptions & {
  executable: string;
  timeoutMs: number;
  diagnosticTimeoutMs: number;
  allowWorkers: () => boolean;
  promptFor: (issue: number) => string;
  signal?: AbortSignal;
  run?: typeof runCodexProcess;
};

export async function dispatchAndExecute(options: ExecutionOptions) {
  const { store, owner, executable, timeoutMs, diagnosticTimeoutMs, signal } = options;
  const now = options.clock ?? Date.now;
  const run = options.run ?? runCodexProcess;
  const allowed = () => !signal?.aborted && options.allowWorkers();
  // Reserve the process stop and diagnostic windows within the original lease.
  const requiredMs = timeoutMs + diagnosticTimeoutMs + 20_000;
  if (![timeoutMs, diagnosticTimeoutMs].every((time) => Number.isSafeInteger(time) && time > 0) ||
    !Number.isSafeInteger(requiredMs) || options.leaseMs <= requiredMs) {
    throw new RangeError("The lease must cover the worker, diagnostic and process cleanup");
  }
  if (!allowed()) return { assignments: [], failures: [], outcomes: [] };
  const batch = await dispatchReady(options);
  const outcomes = await Promise.allSettled(batch.assignments.map(async ({ issue, attempt }) => {
    const started = now();
    if (!allowed()) {
      store.finish(attempt.id, owner, started, "paused", { error: "Launch paused by coordinator" });
      return { issue, status: "paused" as const };
    }
    const prompt = options.promptFor(issue);
    if (!store.claimLaunch(attempt.id, owner, started, started + requiredMs)) {
      return { issue, status: "unclaimed" as const };
    }
    const { result } = await runRoutedCodex(
      { executable, cwd: attempt.worktree, timeoutMs, signal, prompt },
      "implementation", attempt.number - 1, { dryRun: false, run },
    );
    if (!result) {
      const recorded = store.finish(attempt.id, owner, now(), "blocked", { error: "Model launch was not admitted" });
      return { issue, status: "blocked" as const, recorded };
    }
    if (result.status === "interrupted") {
      const recorded = await handleInterruption({
        store, attempt, interruption: result, executable, diagnosticTimeoutMs,
        allowDiagnostic: allowed, signal, clock: now, run,
      });
      return { issue, status: result.reason, recorded };
    }
    if (result.status !== "exited") return { issue, status: result.status };
    const usage = result.turn.status === "completed" ? result.turn.usage : null;
    store.recordUsage(attempt.id, "implementation", "implementer", now(), usage);
    const recorded = store.finish(attempt.id, owner, now(), "blocked", {
      error: result.exitCode === 0 ? "Worker exited; validation handoff pending" : "Worker exit requires classification",
    });
    return { issue, status: "exited" as const, recorded };
  }));
  return { ...batch, outcomes };
}
