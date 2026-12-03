import { execFile } from "node:child_process";
import { readCodexTurn, type CodexTurn } from "./codex-events.ts";

type CodexInvocation = {
  executable: string;
  args: readonly string[];
  cwd: string;
  timeoutMs: number;
  signal?: AbortSignal;
};

type ProcessResult =
  | { status: "dry-run" }
  | { status: "exited"; exitCode: number; turn: CodexTurn }
  | { status: "interrupted"; reason: "cancelled" | "terminated" | "process-error" };

// Callers supply trusted arguments and are responsible for admission and credential checks.
export function runCodexProcess(
  invocation: CodexInvocation,
  options: { dryRun: boolean },
): Promise<ProcessResult> {
  if (options.dryRun) return Promise.resolve({ status: "dry-run" });
  if (invocation.signal?.aborted) {
    return Promise.resolve({ status: "interrupted", reason: "cancelled" });
  }
  if (!Number.isSafeInteger(invocation.timeoutMs) || invocation.timeoutMs < 1 || invocation.timeoutMs > 2_147_483_647) {
    throw new RangeError("Codex requires a process timeout between 1 and 2147483647 milliseconds");
  }

  return new Promise((resolve) => {
    const child = execFile(invocation.executable, [...invocation.args], {
      cwd: invocation.cwd,
      timeout: invocation.timeoutMs,
      signal: invocation.signal,
      maxBuffer: 4 * 1024 * 1024,
      windowsHide: true,
      encoding: "utf8",
    }, (error, stdout) => {
      if (!error || typeof error.code === "number") {
        const exitCode = typeof error?.code === "number" ? error.code : 0;
        resolve({ status: "exited", exitCode, turn: readCodexTurn(stdout, exitCode) });
        return;
      }

      const reason = error.code === "ABORT_ERR" ? "cancelled" : error.killed ? "terminated" : "process-error";
      resolve({ status: "interrupted", reason });
    });
    child.stdin?.end();
  });
}
