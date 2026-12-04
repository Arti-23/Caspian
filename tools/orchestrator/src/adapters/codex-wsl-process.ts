import { execFile } from "node:child_process";
import { randomUUID } from "node:crypto";
import { homedir } from "node:os";
import { join } from "node:path";
import { setTimeout as delay } from "node:timers/promises";
import { readCodexTurn } from "./codex-events.ts";
import type { CodexInvocation, ProcessResult } from "./codex-process.ts";

async function systemctl(args: string[]): Promise<string | null> {
  return new Promise((resolve) => {
    execFile("/usr/bin/systemctl", ["--user", ...args], {
      encoding: "utf8",
      timeout: 2_000,
    }, (error, stdout) => resolve(error ? null : stdout.trim()));
  });
}

export async function runWslCodexProcess(invocation: CodexInvocation): Promise<ProcessResult> {
  const unit = `caspian-codex-${randomUUID()}.service`;
  const home = homedir();
  const environment = [
    `HOME=${home}`,
    `PATH=${join(home, ".local/bin")}:/usr/local/bin:/usr/bin:/bin`,
  ];
  if (process.env.CODEX_HOME) environment.push(`CODEX_HOME=${process.env.CODEX_HOME}`);

  let finished = false;
  let stop: Promise<boolean> | undefined;
  const cancel = () => {
    // An abort may arrive before systemd has registered the transient unit.
    stop ??= (async () => {
      for (let attempt = 0; attempt < 40 && !finished; attempt += 1) {
        if (await systemctl(["stop", unit]) !== null) return true;
        await delay(25);
      }
      return false;
    })();
  };

  const result = new Promise<{ error: (Error & { code?: string | number }) | null; stdout: string }>((resolve) => {
    const child = execFile("/usr/bin/systemd-run", [
      "--user", "--quiet", "--wait", "--pipe",
      "--service-type=exec", "--expand-environment=no",
      "--unit", unit,
      "--working-directory", invocation.cwd,
      "--property=KillMode=control-group",
      "--property=KillSignal=SIGKILL",
      "--property=TimeoutStartSec=5s",
      "--property=TimeoutStopSec=2s",
      `--property=RuntimeMaxSec=${invocation.timeoutMs}ms`,
      "--",
      "/usr/bin/env", "-i", ...environment, invocation.executable, ...invocation.args,
    ], { encoding: "utf8", maxBuffer: 4 * 1024 * 1024 }, (error, stdout) => {
      finished = true;
      resolve({ error, stdout });
    });
    child.stdin?.end();
  });

  invocation.signal?.addEventListener("abort", cancel, { once: true });
  if (invocation.signal?.aborted) cancel();
  try {
    const { error, stdout } = await result;
    if (stop && await stop) return { status: "interrupted", reason: "cancelled" };
    if (!error) {
      if (stop) return { status: "interrupted", reason: "cancelled" };
      return { status: "exited", exitCode: 0, turn: readCodexTurn(stdout, 0) };
    }

    const state = await systemctl(["show", "--property=Result", "--value", unit]);
    if (state === "timeout") return { status: "interrupted", reason: stop ? "cancelled" : "terminated" };
    if (state === "exit-code" && typeof error.code === "number") {
      return { status: "exited", exitCode: error.code, turn: readCodexTurn(stdout, error.code) };
    }

    // Handle launcher failures, including an overflow that kills systemd-run.
    await systemctl(["stop", unit]);
    return { status: "interrupted", reason: "process-error" };
  } finally {
    invocation.signal?.removeEventListener("abort", cancel);
    await systemctl(["reset-failed", unit]);
  }
}
