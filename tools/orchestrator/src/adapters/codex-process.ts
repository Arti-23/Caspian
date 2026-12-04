import { execFile } from "node:child_process";
import { release } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { readCodexTurn, type CodexTurn } from "./codex-events.ts";
import { runWslCodexProcess } from "./codex-wsl-process.ts";

export type CodexInvocation = {
  executable: string;
  args: readonly string[];
  cwd: string;
  timeoutMs: number;
  signal?: AbortSignal;
};

export type ProcessResult =
  | { status: "dry-run" }
  | { status: "exited"; exitCode: number; turn: CodexTurn }
  | { status: "interrupted"; reason: "cancelled" | "terminated" | "process-error" };

function quoteWindowsArgument(argument: string): string {
  // Escape backslashes before quotes and before the closing delimiter.
  return '"' + argument.replace(/(\\*)("|$)/gu, (_, slashes: string, quote: string) =>
    slashes + slashes + (quote ? '\\"' : ""),
  ) + '"';
}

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

  if (process.platform === "linux" && release().toLowerCase().includes("microsoft")) {
    return runWslCodexProcess(invocation);
  }

  return new Promise((resolve) => {
    const windows = process.platform === "win32";
    const executable = windows
      ? join(process.env.SystemRoot ?? "C:/Windows", "System32", "WindowsPowerShell", "v1.0", "powershell.exe")
      : invocation.executable;
    const args = windows
      ? ["-NoProfile", "-NonInteractive", "-File", fileURLToPath(new URL("./codex-job.ps1", import.meta.url))]
      : [...invocation.args];
    const child = execFile(executable, args, {
      cwd: invocation.cwd,
      timeout: invocation.timeoutMs,
      signal: invocation.signal,
      killSignal: "SIGKILL",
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
      const finish = () => resolve({ status: "interrupted", reason });
      if (windows && child.pid && child.exitCode === null && child.signalCode === null) {
        child.once("close", finish);
      } else {
        finish();
      }
    });

    if (windows) {
      const request = JSON.stringify({
        executable: invocation.executable,
        commandLine: invocation.args.map(quoteWindowsArgument).join(" "),
      });
      child.stdin?.on("error", () => {
        // The process callback reports startup failure or cancellation.
      });
      child.stdin?.end(Buffer.from(request).toString("base64"));
    } else {
      child.stdin?.end();
    }
  });
}
