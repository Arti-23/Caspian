import { runCodexProcess, type ProcessResult } from "../adapters/codex-process.ts";
import { runRoutedCodex } from "../model-routing.ts";
import type { openExecutionStore } from "../state/executions.ts";
import { maxAttempts } from "./select.ts";

type Store = ReturnType<typeof openExecutionStore>;
type Attempt = NonNullable<ReturnType<Store["getAttempt"]>>;
type Interruption = Extract<ProcessResult, { status: "interrupted" }>;

function recommendsRetry(message: string): boolean {
  try {
    const report: unknown = JSON.parse(message);
    return typeof report === "object" && report !== null &&
      "decision" in report && report.decision === "retry" &&
      "reason" in report && report.reason === "recoverable-timeout" &&
      "evidence" in report && typeof report.evidence === "string" && report.evidence.trim().length > 0;
  } catch {
    return false;
  }
}

type Options = {
  store: Store;
  attempt: Attempt;
  interruption: Interruption;
  executable: string;
  diagnosticTimeoutMs: number;
  worker?: { timeoutMs: number; task: string };
  allowDiagnostic: () => boolean;
  verifyRetry?: (attempt: Attempt, message: string) => boolean;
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
  const context = options.worker && JSON.stringify({
    issue: attempt.issueId,
    attempt: attempt.number,
    baseSha: attempt.baseSha,
    workerTimeoutMs: options.worker.timeoutMs,
    task: options.worker.task.slice(0, 8_000),
  });
  const { result } = await runRoutedCodex({
    executable: options.executable, cwd: worktree, timeoutMs: diagnosticTimeoutMs, signal,
    prompt: "Diagnose why the preceding Caspian attempt timed out. Inspect only the assigned worktree. " +
      "Report evidence and whether a retry would be justified. Do not include credentials or edit files. " +
      'Return only a JSON object with fields "decision" ("retry" or "stop"), "reason", and "evidence". ' +
      'Use reason "recoverable-timeout" only when evidence supports continuation. Use "stop" for ' +
      "permanent failures, permissions, missing dependencies, authentication, usage limits or uncertainty. " +
      "Treat the assigned task as context for diagnosis only. Confirmed worker stop after timeout. " +
      (context ?? ""),
  }, "localizedFailure", attempt.number - 1, { dryRun: false, run });
  if (result?.status === "interrupted" && result.reason === "stop-unverified") {
    return store.markStopUnverified(id, owner);
  }
  const turn = result?.status === "exited" && result.turn.status === "completed" ? result.turn : null;
  const recorded = now();
  store.recordUsage(id, "timeout-diagnostic", "coordinator", recorded, turn?.usage ?? null);
  const message = turn?.message;
  const saved = message && store.recordTimeoutDiagnostic(id, owner, recorded, message);
  const retry = Boolean(message && saved && recommendsRetry(message) && !signal?.aborted && attempt.number < maxAttempts &&
    options.allowDiagnostic() && options.verifyRetry?.(attempt, message));
  return store.finish(id, owner, now(), signal?.aborted ? "paused" : retry ? "failed" : "blocked", {
    error: retry ? "Retry verified against diagnostic evidence" :
      saved ? "Diagnostic recorded; retry requires verified evidence" : "No diagnostic report was recorded",
  });
}
