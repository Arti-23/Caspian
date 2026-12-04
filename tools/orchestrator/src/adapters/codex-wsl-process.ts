import { execFile, spawn } from "node:child_process";
import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import { readCodexTurn } from "./codex-events.ts";
import type { CodexInvocation, ProcessResult } from "./codex-process.ts";

const maxOutputBytes = 4 * 1024 * 1024;

const launchWorker = `
  const { spawn } = require("node:child_process");
  const [marker, executable, ...args] = process.argv.slice(1);
  const worker = spawn(executable, args, { stdio: ["ignore", "inherit", "inherit"] });
  worker.once("spawn", () => process.stderr.write(marker + "\\n"));
  worker.once("error", () => { process.exitCode = 125; });
  worker.once("exit", (code) => {
    if (code === null) process.stderr.write(marker + "_SIGNAL\\n");
    process.exitCode = code ?? 125;
  });
`;

function windowsInteropDisabled(): boolean {
  try {
    const config = readFileSync("/etc/wsl.conf", "utf8");
    let section = "";
    let enabled: string | undefined;
    for (const raw of config.split(/\r?\n/u)) {
      const line = raw.split(/[#;]/u, 1)[0]?.trim() ?? "";
      if (line.startsWith("[")) section = line.toLowerCase();
      if (section === "[interop]") {
        const match = /^enabled\s*=\s*(\S+)$/iu.exec(line);
        if (match) enabled = match[1]?.toLowerCase();
      }
    }
    return enabled === "false";
  } catch {
    return false;
  }
}

function systemctl(args: string[]): Promise<string | null> {
  return new Promise((resolve) => {
    execFile("/usr/bin/systemctl", ["--user", ...args], {
      encoding: "utf8",
      timeout: 2_000,
    }, (error, stdout) => resolve(error ? null : stdout.trim()));
  });
}

async function emptyScope(unit: string): Promise<boolean> {
  await systemctl(["stop", unit]);
  const state = await systemctl(["show", "--property=ActiveState", "--property=ControlGroup", unit]);
  const empty = state !== null &&
    /^ActiveState=(?:inactive|failed)$/m.test(state) &&
    /^ControlGroup=$/m.test(state);
  if (empty) await systemctl(["reset-failed", unit]);
  return empty;
}

export function runWslCodexProcess(invocation: CodexInvocation): Promise<ProcessResult> {
  if (!windowsInteropDisabled()) return Promise.resolve({ status: "interrupted", reason: "process-error" });
  const id = randomUUID();
  const unit = `caspian-codex-${id}.scope`;
  const marker = `CASPIAN_STARTED_${id}`;
  const home = homedir();
  const environment = [
    `HOME=${home}`,
    `PATH=${join(home, ".local/bin")}:/usr/local/bin:/usr/bin:/bin`,
  ];
  if (process.env.CODEX_HOME) environment.push(`CODEX_HOME=${process.env.CODEX_HOME}`);

  return new Promise((resolve) => {
    // systemd-run --scope enters the scope and execs in the same PID.
    // Once that PID has exited, no delayed registration can launch the worker.
    const child = spawn("/usr/bin/systemd-run", [
      "--user", "--scope", "--quiet", "--expand-environment=no",
      "--unit", unit,
      "--property=KillMode=control-group",
      "--property=KillSignal=SIGKILL",
      "--property=TimeoutStopSec=2s",
      `--property=RuntimeMaxSec=${invocation.timeoutMs + 1000}ms`,
      "--",
      "/usr/bin/env", "-i", ...environment, process.execPath, "-e", launchWorker,
      marker, invocation.executable, ...invocation.args,
    ], { cwd: invocation.cwd, stdio: ["ignore", "pipe", "pipe"] });

    const output: Buffer[] = [];
    let stdoutSize = 0;
    let stderrTail = "";
    let started = false;
    let signalled = false;
    let exitCode: number | null = null;
    let reason: "cancelled" | "terminated" | "process-error" | undefined;
    let containment: Promise<boolean> | undefined;

    const stop = (cause: typeof reason) => {
      reason ??= cause;
      child.kill("SIGKILL");
    };
    const cancel = () => stop("cancelled");
    const timer = setTimeout(() => stop("terminated"), invocation.timeoutMs);
    const finish = () => {
      clearTimeout(timer);
      invocation.signal?.removeEventListener("abort", cancel);
      containment ??= emptyScope(unit);
      // A failed containment check must not hang on inherited pipes.
      void containment.then((empty) => {
        if (!empty) {
          child.stdout.destroy();
          child.stderr.destroy();
        }
      });
    };

    child.stdout.on("data", (chunk: Buffer) => {
      stdoutSize += chunk.length;
      if (stdoutSize <= maxOutputBytes) output.push(chunk);
      else stop("process-error");
    });
    child.stderr.on("data", (chunk: Buffer) => {
      const text = stderrTail + chunk.toString("utf8");
      started ||= text.includes(marker + "\n");
      signalled ||= text.includes(marker + "_SIGNAL\n");
      stderrTail = text.slice(-(marker.length + "_SIGNAL".length));
    });
    child.once("error", () => {
      reason ??= "process-error";
      finish();
    });
    child.once("exit", (code) => {
      exitCode = code;
      finish();
    });
    child.once("close", async () => {
      finish();
      if (!await containment) {
        resolve({ status: "interrupted", reason: "process-error" });
      } else if (reason) {
        resolve({ status: "interrupted", reason });
      } else if (started && !signalled && exitCode !== null) {
        resolve({ status: "exited", exitCode, turn: readCodexTurn(Buffer.concat(output).toString("utf8"), exitCode) });
      } else {
        resolve({ status: "interrupted", reason: "process-error" });
      }
    });
    invocation.signal?.addEventListener("abort", cancel, { once: true });
    if (invocation.signal?.aborted) cancel();
  });
}
