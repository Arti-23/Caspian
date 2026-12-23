import { execFile, spawn } from "node:child_process";
import { randomUUID } from "node:crypto";
import { readFileSync, readdirSync, realpathSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import { readCodexTurn } from "./codex-events.ts";
import type { CodexInvocation, ProcessResult } from "./codex-process.ts";

const maxOutputBytes = 4 * 1024 * 1024;

const launchWorker = `
  const { spawn } = require("node:child_process");
  const { writeSync } = require("node:fs");
  const [executable, ...args] = process.argv.slice(1);
  const worker = spawn(executable, args, { stdio: ["ignore", "inherit", "inherit"] });
  worker.once("spawn", () => writeSync(3, "started\\n"));
  worker.once("error", () => { process.exitCode = 125; });
  worker.once("exit", (code) => {
    if (code === null) writeSync(3, "signal\\n");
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
    const binfmt = "/proc/sys/fs/binfmt_misc";
    const entries = readdirSync(binfmt);
    return enabled === "false" && entries.includes("status") && entries
      .filter((name) => name.startsWith("WSLInterop"))
      .every((name) => readFileSync(join(binfmt, name), "utf8").startsWith("disabled\n"));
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

export async function emptyScope(unit: string): Promise<boolean> {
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
  let dnsPath: string;
  let checkout: string;
  let stateDirectory: string | undefined;
  const home = homedir();
  try {
    dnsPath = realpathSync("/etc/resolv.conf");
    checkout = realpathSync(invocation.cwd);
    if (process.env.CODEX_HOME) stateDirectory = realpathSync(process.env.CODEX_HOME);
  } catch {
    return Promise.resolve({ status: "interrupted", reason: "process-error" });
  }
  const stateRoot = join(home, ".local/state/caspian-codex");
  if (!checkout.startsWith(home + "/") ||
    (stateDirectory && stateDirectory !== stateRoot && !stateDirectory.startsWith(stateRoot + "/"))) {
    return Promise.resolve({ status: "interrupted", reason: "process-error" });
  }
  const id = randomUUID();
  const unit = `caspian-codex-${id}.scope`;
  const environment = [
    `HOME=${home}`,
    `PATH=${join(home, ".local/bin")}:/usr/local/bin:/usr/bin:/bin`,
  ];
  if (stateDirectory) environment.push(`CODEX_HOME=${stateDirectory}`);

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
      "/usr/bin/env", "-i", ...environment, "/usr/bin/bwrap",
      "--ro-bind", "/", "/",
      invocation.readOnlyCheckout ? "--ro-bind" : "--bind", checkout, checkout,
      ...(stateDirectory ? ["--bind", stateDirectory, stateDirectory] : []),
      "--tmpfs", "/tmp",
      "--tmpfs", "/run",
      "--tmpfs", "/mnt",
      "--tmpfs", "/sys/fs/cgroup",
      "--ro-bind", "/etc/resolv.conf", dnsPath,
      "--unshare-pid", "--proc", "/proc", "--dev", "/dev",
      "--", process.execPath, "-e", launchWorker, "--", invocation.executable, ...invocation.args,
    ], { cwd: checkout, stdio: ["ignore", "pipe", "ignore", "pipe"] });
    // The supervisor reports status on fd 3. The worker receives only fds 0, 1 and 2.
    const control = child.stdio[3];

    const output: Buffer[] = [];
    let stdoutSize = 0;
    let workerStatus = "";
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
          child.stdout?.destroy();
          control?.destroy();
        }
      });
    };

    child.stdout?.on("data", (chunk: Buffer) => {
      stdoutSize += chunk.length;
      if (stdoutSize <= maxOutputBytes) output.push(chunk);
      else stop("process-error");
    });
    control?.on("data", (chunk: Buffer) => {
      workerStatus += chunk.toString("utf8");
      if (workerStatus.length > 32) stop("process-error");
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
        resolve({ status: "interrupted", reason: "stop-unverified" });
      } else if (reason) {
        resolve({ status: "interrupted", reason });
      } else if (workerStatus === "started\n" && exitCode !== null) {
        resolve({ status: "exited", exitCode, turn: readCodexTurn(Buffer.concat(output).toString("utf8"), exitCode) });
      } else {
        resolve({ status: "interrupted", reason: "process-error" });
      }
    });
    invocation.signal?.addEventListener("abort", cancel, { once: true });
    if (invocation.signal?.aborted) cancel();
  });
}
