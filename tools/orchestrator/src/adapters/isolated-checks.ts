import { execFileSync, spawn } from "node:child_process";
import { randomUUID } from "node:crypto";
import { mkdir, mkdtemp, rm, stat, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { emptyScope } from "./codex-wsl-process.ts";

const gitEnvironment = { PATH: "/usr/bin:/bin", GIT_CONFIG_GLOBAL: "/dev/null", GIT_CONFIG_NOSYSTEM: "1", GIT_ATTR_NOSYSTEM: "1" };
const gitArguments = ["--no-replace-objects", "-c", "core.attributesfile=/dev/null"];

function execute(executable: string, args: string[], signal: AbortSignal, env?: NodeJS.ProcessEnv): Promise<boolean> {
  return new Promise((resolve) => {
    const child = spawn(executable, args, { signal, env, stdio: "ignore" });
    child.on("error", () => {});
    child.once("close", (code) => resolve(code === 0));
  });
}

const packageManager = "#!/bin/sh\n[ \"$1\" = pnpm ] || exit 2\nshift\nexec /tools/pnpm \"$@\"\n";

export function createIsolatedChecks(nodePath: string, pnpmDirectory: string) {
  return async ({ worktree, sha }: { worktree: string; sha: string }, signal = AbortSignal.timeout(300_000)) => {
    if (!/^[a-f0-9]{40}$/u.test(sha)) throw new TypeError("Checks require an exact SHA");
    const scratch = await mkdtemp(join(tmpdir(), "caspian-checks-"));
    let preserve = false;
    try {
      const archive = join(scratch, "candidate.tar");
      await mkdir(join(scratch, "work"));
      await writeFile(join(scratch, "corepack"), packageManager, { mode: 0o755 });
      await writeFile(join(scratch, "pnpm"), '#!/bin/sh\nexec /tools/node /tools/pnpm-package/bin/pnpm.cjs "$@"\n', { mode: 0o755 });
      const git = (...args: string[]) => execFileSync("/usr/bin/git", [...gitArguments, ...args],
        { cwd: worktree, env: gitEnvironment, encoding: "utf8", timeout: 5_000 });
      const attributes = git("rev-parse", "--path-format=absolute", "--git-path", "info/attributes").trim();
      const localAttributes = await stat(attributes).then(() => true, (error: NodeJS.ErrnoException) => {
        if (error.code === "ENOENT") return false;
        throw error;
      });
      if (localAttributes || git("ls-tree", "-r", "--name-only", "-z", sha).split("\0")
        .some((path) => path.split("/").at(-1) === ".gitattributes")) {
        return { outcome: "failed", detail: "El SHA contiene reglas que podrían alterar la exportación" } as const;
      }
      if (!await execute("/usr/bin/git", [...gitArguments, "-C", worktree, "archive", "--format=tar",
        "--output", archive, sha], signal, gitEnvironment)) {
        return { outcome: "failed", detail: "No se pudo exportar el SHA" } as const;
      }

      const stages = [
        ["dependencies", "tar -xf /candidate.tar && git init -q && corepack pnpm install --frozen-lockfile --ignore-scripts --ignore-pnpmfile"],
        ["checks", "corepack pnpm lint && corepack pnpm typecheck && corepack pnpm test && corepack pnpm build"],
      ] as const;
      for (const [stage, script] of stages) {
        const unit = `caspian-checks-${randomUUID()}.scope`;
        const passed = await execute("/usr/bin/systemd-run", [
          "--user", "--scope", "--quiet", "--expand-environment=no", "--unit", unit,
          "--property=KillMode=control-group", "--property=KillSignal=SIGKILL", "--property=TimeoutStopSec=2s",
          "--property=RuntimeMaxSec=300s", "--", "/usr/bin/bwrap",
          "--unshare-pid", "--unshare-ipc", "--unshare-uts", "--die-with-parent",
          ...(stage === "checks" ? ["--unshare-net"] : []),
          "--ro-bind", "/usr", "/usr", "--ro-bind", "/lib", "/lib", "--ro-bind", "/lib64", "/lib64",
          "--symlink", "/usr/bin", "/bin", "--ro-bind-try", "/etc/resolv.conf", "/etc/resolv.conf",
          "--ro-bind-try", "/etc/ssl", "/etc/ssl", "--ro-bind-try", "/etc/nsswitch.conf", "/etc/nsswitch.conf",
          "--proc", "/proc", "--dev", "/dev", "--tmpfs", "/tmp",
          "--dir", "/tools", "--ro-bind", nodePath, "/tools/node", "--ro-bind", pnpmDirectory, "/tools/pnpm-package", "--ro-bind", join(scratch, "pnpm"), "/tools/pnpm",
          "--ro-bind", join(scratch, "corepack"), "/tools/corepack",
          "--bind", join(scratch, "work"), "/work", "--ro-bind", archive, "/candidate.tar",
          "--chdir", "/work", "--clearenv", "--setenv", "HOME", "/tmp",
          "--setenv", "PATH", "/tools:/usr/bin:/bin", "--setenv", "CI", "true",
          "--setenv", "NEXT_TELEMETRY_DISABLED", "1", "--setenv", "npm_config_store_dir", "/work/.pnpm-store", "--", "/bin/sh", "-ec", script,
        ], signal);
        if (!await emptyScope(unit)) {
          preserve = true;
          return { outcome: "stop-unverified" } as const;
        }
        if (!passed) return { outcome: "failed", detail: `Falló la etapa aislada: ${stage}` } as const;
      }
      return { outcome: "passed", detail: "SHA exportado: lint, typecheck, test y build en aislamiento" } as const;
    } finally {
      if (!preserve) await rm(scratch, { recursive: true, force: true });
    }
  };
}
