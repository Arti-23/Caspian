import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { realpathSync } from "node:fs";
import { dirname, join } from "node:path";
import { createGithubPublisher } from "./github-publisher.ts";

type WorktreeOptions = {
  repository: string;
  checkout: string;
  worktreeRoot: string;
};

export function createGitWorktrees(options: WorktreeOptions) {
  const checkout = realpathSync.native(options.checkout);
  const root = realpathSync.native(options.worktreeRoot);
  const env: NodeJS.ProcessEnv = {};
  for (const [key, value] of Object.entries(process.env)) {
    if (["PATH", "SYSTEMROOT", "WINDIR", "TEMP", "TMP"].includes(key.toUpperCase())) env[key] = value;
  }
  env.GIT_TERMINAL_PROMPT = "0";
  env.GIT_CONFIG_NOSYSTEM = "1";
  env.GIT_CONFIG_GLOBAL = process.platform === "win32" ? "NUL" : "/dev/null";
  function git(args: string[], environment = env): string {
    return execFileSync("git", ["-c", "core.hooksPath=/dev/null", ...args], {
      cwd: checkout, env: environment, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"], timeout: 15_000,
    }).trimEnd();
  }
  const remote = "https://github.com/" + options.repository;
  if (git(["remote", "get-url", "origin"]).replace(/\.git$/u, "").toLowerCase() !== remote.toLowerCase()) {
    throw new Error("The checkout origin does not match the authorized GitHub repository");
  }

  function developSha(): string {
    return git(["rev-parse", "--verify", "refs/remotes/origin/develop^{commit}"]);
  }

  function containsIntegratedCommit(commit: string, base: string): boolean {
    const sha = /^(?:[a-f0-9]{40}|[a-f0-9]{64})$/u;
    if (!sha.test(commit) || !sha.test(base)) return false;
    try {
      if (git(["--no-replace-objects", "cat-file", "-t", commit]) !== "commit") return false;
      git(["--no-replace-objects", "merge-base", "--is-ancestor", commit, base]);
      return true;
    } catch {
      return false;
    }
  }

  const url = remote + ".git";

  function assertTransportConfiguration(): void {
    const configuration = git(["config", "--includes", "--name-only", "--list"]).split(/\r?\n/u);
    const remoteName = "remote." + url.toLowerCase() + ".";
    if (configuration.some((name) => /^(?:url|http|credential|include|includeif)\./iu.test(name) ||
      name.toLowerCase().startsWith(remoteName))) {
      throw new Error("The checkout contains Git transport overrides");
    }
  }

  function refreshDevelop(): string {
    assertTransportConfiguration();
    git([
      "-c", "credential.helper=", "-c", "http.followRedirects=false",
      "fetch", "--no-tags", "--no-recurse-submodules", url,
      "refs/heads/develop:refs/remotes/origin/develop",
    ]);
    return developSha();
  }

  function publisher(
    installationToken: () => Promise<string>,
    isValidatedAdvance: (repository: string, sha: string, base: string) => Promise<boolean>,
    stillAuthorized: () => boolean = () => true,
  ) {
    async function execute(operation: string, head: string): Promise<void> {
      let verified: { sha: string; base: string } | undefined;
      const guarded = createGithubPublisher({
        repository: options.repository,
        installationToken,
        isValidatedAdvance: async (repository, sha) => {
          const base = refreshDevelop();
          if (!containsIntegratedCommit(base, sha) || !await isValidatedAdvance(repository, sha, base)) return false;
          verified = { sha, base };
          return true;
        },
        push: async (_, refspec, token) => {
          const candidate = verified;
          if (!candidate || refspec !== candidate.sha + ":refs/heads/develop" ||
            refreshDevelop() !== candidate.base) {
            throw new Error("GitHub Publisher requires fresh validation against develop");
          }
          if (candidate.sha === candidate.base) return;
          assertTransportConfiguration();
          if (!stillAuthorized()) throw new Error("GitHub Publisher authorization expired before push");
          const authorization = Buffer.from("x-access-token:" + token, "utf8").toString("base64");
          try {
            git([
              "-c", "credential.helper=", "-c", "http.followRedirects=false", "-c", "push.followTags=false",
              "push", "--no-signed", "--recurse-submodules=no", url, refspec,
            ], {
              ...env, GIT_CONFIG_COUNT: "1",
              GIT_CONFIG_KEY_0: "http." + url + ".extraHeader",
              GIT_CONFIG_VALUE_0: "Authorization: Basic " + authorization,
            });
          } catch {
            // A failed transport can still have updated the remote. Verify before returning.
          }
          if (!containsIntegratedCommit(candidate.sha, refreshDevelop())) {
            throw new Error("GitHub Publisher could not verify the candidate in develop");
          }
        },
      });
      await guarded.execute(operation, head);
    }
    return { execute };
  }

  function plannedPath(issue: number, id: string): string {
    if (!Number.isSafeInteger(issue) || issue < 1 || !/^[a-f0-9-]{36}$/u.test(id)) {
      throw new TypeError("Invalid worktree identity");
    }
    return join(root, "issue-" + issue + "-" + id);
  }

  function create(issue: number, id: string, base: string): string {
    if (!/^(?:[a-f0-9]{40}|[a-f0-9]{64})$/u.test(base) || developSha() !== base) {
      throw new Error("The requested attempt base does not match origin/develop");
    }
    const path = plannedPath(issue, id);
    git(["worktree", "add", "--detach", path, base]);
    return realpathSync.native(path);
  }

  function resume(issue: number, previousPath: string, base: string): string {
    const location = realpathSync.native(previousPath);
    if (dirname(location) !== root || !new RegExp("^issue-" + issue + "-[a-f0-9-]{36}$", "u").test(
      location.slice(root.length + 1),
    )) {
      throw new Error("Previous worktree is outside the assigned issue root");
    }
    const registered = git(["worktree", "list", "--porcelain", "-z"]).split("\0")
      .filter((field) => field.startsWith("worktree "))
      .some((field) => {
        try {
          return realpathSync.native(field.slice(9)) === location;
        } catch {
          return false;
        }
      });
    const head = registered && git(["--no-replace-objects", "-C", location, "rev-parse", "--verify", "HEAD"]);
    if (developSha() !== base || !head || !containsIntegratedCommit(base, head)) {
      throw new Error("Previous worktree must be reconciled against develop");
    }
    return location;
  }

  function scopedProgress(issue: number, worktree: string, base: string, scope: readonly string[]) {
    try {
      const location = resume(issue, worktree, base);
      const scopedGit = (args: string[]) => git(["--no-replace-objects", "-C", location, ...args]);
      const changed = scopedGit(["diff", "--name-only", "--no-renames", "-z", base, "--"]);
      const untracked = scopedGit(["ls-files", "--others", "--exclude-standard", "-z"]);
      const paths = (changed + untracked).split("\0").filter(Boolean);
      if (paths.some((path) => !scope.some((allowed) => {
        const normalized = path.toLowerCase();
        return normalized === allowed || normalized.startsWith(allowed + "/");
      }))) return undefined;
      const diff = scopedGit(["diff", "--binary", "--no-ext-diff", "--no-textconv", "--no-renames", base, "--"]);
      return {
        hasChanges: paths.length > 0,
        fingerprint: createHash("sha256").update(JSON.stringify([diff, untracked])).digest("hex"),
      };
    } catch {
      return undefined;
    }
  }

  function cleanReviewHead(issue: number, worktree: string, base: string): string {
    const location = resume(issue, worktree, base);
    if (git(["-C", location, "status", "--porcelain", "--untracked-files=all"])) {
      throw new Error("Review requires a clean candidate worktree");
    }
    return git(["--no-replace-objects", "-C", location, "rev-parse", "--verify", "HEAD"]);
  }

  function removeUnused(path: string, issue: number, id: string): void {
    const expected = plannedPath(issue, id);
    const actual = realpathSync.native(path);
    if (actual !== realpathSync.native(expected) || dirname(actual) !== root) {
      throw new Error("Refusing to remove a worktree outside the assigned attempt");
    }
    // Git refuses to remove the worktree if it contains changes.
    git(["worktree", "remove", actual]);
  }

  return { repository: options.repository.toLowerCase(), developSha, refreshDevelop, containsIntegratedCommit, plannedPath, create, resume, scopedProgress, cleanReviewHead, removeUnused, publisher };
}
