import { runCodexProcess, type ProcessResult } from "../adapters/codex-process.ts";
import type { openExecutionStore } from "../state/executions.ts";

type Store = ReturnType<typeof openExecutionStore>;
type Attempt = NonNullable<ReturnType<Store["getAttempt"]>>;
type Interruption = Extract<ProcessResult, { status: "interrupted" }>;

type Options = {
  store: Store;
  attempt: Attempt;
  interruption: Interruption;
  executable: string;
  diagnosticTimeoutMs: number;
  allowDiagnostic: () => boolean;
  signal?: AbortSignal;
  clock?: () => number;
  run?: typeof runCodexProcess;
};

export async function handleInterruption(options: Options) {
  const { store, attempt, interruption, diagnosticTimeoutMs, signal } = options;
  const now = options.clock ?? Date.now;
  const { id, owner, worktree } = attempt;
  if (!Number.isSafeInteger(diagnosticTimeoutMs) || diagnosticTimeoutMs < 1) {
    throw new RangeError("Expected a positive diagnostic timeout");
  }
  if (interruption.reason === "stop-unverified") {
    return store.markStopUnverified(id, owner);
  }
  if (interruption.reason === "cancelled" || signal?.aborted) {
    return store.finish(id, owner, now(), "paused", { error: "Cancelled by operator" });
  }
  if (interruption.reason !== "terminated" || !options.allowDiagnostic()) {
    return store.finish(id, owner, now(), "blocked", { error: "No diagnostic could be admitted" });
  }

  const started = now();
  const current = store.getAttempt(id);
  if (!current || current.setupPending || current.ended !== null || current.owner !== owner) return false;
  if (current.error !== null || current.status !== "running") return false;
  if (current.expires - started <= diagnosticTimeoutMs + 10_000) {
    return store.finish(id, owner, started, "blocked", { error: "Lease is too short to admit a diagnostic" });
  }
  // This transition claims the one diagnostic slot while retaining the implementation lease.
  if (!store.claimTimeoutDiagnostic(id, owner, started)) return false;
  const run = options.run ?? runCodexProcess;
  const result = await run({
    executable: options.executable, cwd: worktree, timeoutMs: diagnosticTimeoutMs, signal,
    args: [
      "-a", "never", "exec", "--sandbox", "read-only", "-c", "forced_login_method=chatgpt",
      "--ephemeral", "--json", "--",
      "Diagnose why the preceding Caspian attempt timed out. Inspect only the assigned worktree. " +
        "Report evidence and whether a retry would be justified. Do not edit files.",
    ],
  }, { dryRun: false });
  if (result.status === "interrupted" && result.reason === "stop-unverified") {
    return store.markStopUnverified(id, owner);
  }
  const usage = result.status === "exited" && result.turn.status === "completed" ? result.turn.usage : null;
  store.recordUsage(id, "timeout-diagnostic", "coordinator", now(), usage);
  return store.finish(id, owner, now(), signal?.aborted ? "paused" : "blocked", {
    error: usage ? "Diagnostic completed; retry requires verified evidence" : "Diagnostic did not complete",
  });
}
