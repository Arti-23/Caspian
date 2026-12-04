import { execFileSync } from "node:child_process";
import { realpathSync } from "node:fs";
import { dirname, join } from "node:path";

type WorktreeOptions = {
  repository: string;
  checkout: string;
  worktreeRoot: string;
};

export function createGitWorktrees(options: WorktreeOptions) {
  const checkout = realpathSync.native(options.checkout);
  const root = realpathSync.native(options.worktreeRoot);
  const env: NodeJS.ProcessEnv = { ...process.env, GIT_TERMINAL_PROMPT: "0" };
  for (const key of ["GIT_DIR", "GIT_WORK_TREE", "GIT_COMMON_DIR", "GIT_INDEX_FILE"] as const) {
    delete env[key];
  }
  function git(args: string[]): string {
    return execFileSync("git", ["-c", "core.hooksPath=/dev/null", ...args], {
      cwd: checkout, env, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"], timeout: 15_000,
    }).trimEnd();
  }
  const remote = "https://github.com/" + options.repository;
  if (git(["remote", "get-url", "origin"]).replace(/\.git$/u, "").toLowerCase() !== remote.toLowerCase()) {
    throw new Error("The checkout origin does not match the authorized GitHub repository");
  }

  function developSha(): string {
    return git(["rev-parse", "--verify", "refs/remotes/origin/develop^{commit}"]);
  }

  function refreshDevelop(): string {
    git(["fetch", "--no-tags", "--no-recurse-submodules", "origin", "refs/heads/develop:refs/remotes/origin/develop"]);
    return developSha();
  }

  function create(issue: number, id: string, base: string): string {
    if (!Number.isSafeInteger(issue) || issue < 1 || !/^[a-f0-9-]{36}$/u.test(id)) {
      throw new TypeError("Invalid synthetic worktree identity");
    }
    if (!/^(?:[a-f0-9]{40}|[a-f0-9]{64})$/u.test(base) || developSha() !== base) {
      throw new Error("The requested attempt base does not match origin/develop");
    }
    const path = join(root, "issue-" + issue + "-" + id);
    git(["worktree", "add", "--detach", path, base]);
    return realpathSync.native(path);
  }

  function removeUnused(path: string, issue: number, id: string): void {
    const expected = join(root, "issue-" + issue + "-" + id);
    if (!Number.isSafeInteger(issue) || issue < 1 || !/^[a-f0-9-]{36}$/u.test(id) ||
      path !== realpathSync.native(expected) || dirname(path) !== root) {
      throw new Error("Refusing to remove a worktree outside the assigned attempt");
    }
    // Git refuses to remove the worktree if it contains changes.
    git(["worktree", "remove", path]);
  }

  return { developSha, refreshDevelop, create, removeUnused };
}
