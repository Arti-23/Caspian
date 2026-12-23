import { execFile } from "node:child_process";
import { randomUUID } from "node:crypto";
import { release } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { readCodexTurn, type CodexTurn } from "./codex-events.ts";
import { runWslCodexProcess } from "./codex-wsl-process.ts";

export type CodexInvocation = {
  executable: string;
  args: readonly string[];
  cwd: string;
  readOnlyCheckout?: boolean;
  timeoutMs: number;
  signal?: AbortSignal;
};

export type ProcessResult =
  | { status: "dry-run" }
  | { status: "exited"; exitCode: number; turn: CodexTurn }
  | { status: "interrupted"; reason: "cancelled" | "terminated" | "process-error" | "stop-unverified" };

function quoteWindowsArgument(argument: string): string {
  // Escape backslashes before quotes and before the closing delimiter.
  return '"' + argument.replace(/(\\*)("|$)/gu, (_, slashes: string, quote: string) =>
    slashes + slashes + (quote ? '\\"' : ""),
  ) + '"';
}

function windowsEnvironment(): NodeJS.ProcessEnv {
  const allowed = new Set([
    "APPDATA", "CODEX_HOME", "COMSPEC", "HOMEDRIVE", "HOMEPATH", "LOCALAPPDATA",
    "PATH", "PATHEXT", "PROGRAMDATA", "SYSTEMDRIVE", "SYSTEMROOT", "TEMP", "TMP",
    "USERPROFILE", "WINDIR",
  ]);
  return Object.fromEntries(Object.entries(process.env).filter(([key]) => allowed.has(key.toUpperCase())));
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
  if ([invocation.executable, ...invocation.args].some((value) => value.includes("\0"))) {
    throw new TypeError("Codex executable and arguments cannot contain NUL");
  }

  if (process.platform === "linux" && release().toLowerCase().includes("microsoft")) {
    return runWslCodexProcess(invocation);
  }
  if (process.platform !== "win32") return Promise.resolve({ status: "interrupted", reason: "process-error" });

  return new Promise((resolve) => {
    const marker = `CASPIAN_RESULT_${randomUUID()}`;
    const executable = join(process.env.SystemRoot ?? "C:/Windows", "System32", "WindowsPowerShell", "v1.0", "powershell.exe");
    const args = ["-NoProfile", "-NonInteractive", "-File", fileURLToPath(new URL("./codex-job.ps1", import.meta.url))];
    const child = execFile(executable, args, {
      cwd: invocation.cwd,
      env: windowsEnvironment(),
      timeout: Math.min(invocation.timeoutMs + 10_000, 2_147_483_647),
      killSignal: "SIGKILL",
      maxBuffer: 4 * 1024 * 1024,
      windowsHide: true,
      encoding: "utf8",
    }, (error, stdout, stderr) => {
      clearTimeout(timer);
      invocation.signal?.removeEventListener("abort", cancel);
      const outcome = stderr.split(/\r?\n/u).findLast((line) => line.startsWith(marker + " "))?.slice(marker.length + 1);
      if (!error && outcome?.startsWith("exit=")) {
        const exitCode = Number(outcome.slice(5));
        resolve({ status: "exited", exitCode, turn: readCodexTurn(stdout, exitCode) });
      } else {
        const reason = !error && (outcome === "cancelled" || outcome === "terminated")
          ? outcome : stopRequested ? "stop-unverified" : "process-error";
        resolve({ status: "interrupted", reason });
      }
    });

    const request = JSON.stringify({
      marker,
      commandLine: [invocation.executable, ...invocation.args].map(quoteWindowsArgument).join(" "),
    });
    child.stdin?.on("error", () => {
      // The process callback reports startup failure or cancellation.
    });
    child.stdin?.write(Buffer.from(request).toString("base64") + "\n");
    let stopRequested = false;
    const stop = (cause: "cancelled" | "terminated") => {
      if (!stopRequested) {
        stopRequested = true;
        child.stdin?.end(cause + "\n");
      }
    };
    const cancel = () => stop("cancelled");
    const timer = setTimeout(() => stop("terminated"), invocation.timeoutMs);
    invocation.signal?.addEventListener("abort", cancel, { once: true });
    if (invocation.signal?.aborted) cancel();
  });
}
