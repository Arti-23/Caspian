export type BacklogIssue = {
  number: number;
  state: "open" | "closed";
  stateReason: string | null;
  body: string;
};

type BacklogOptions = {
  repository: string;
  installationToken: () => Promise<string>;
  request?: typeof fetch;
};

export function createGithubBacklog(options: BacklogOptions) {
  if (!/^[a-z0-9][a-z0-9-]*\/[a-z0-9_.-]+$/iu.test(options.repository) ||
    /\/(?:\.|\.\.)$/u.test(options.repository)) {
    throw new TypeError("Expected a GitHub owner/repository");
  }
  const endpoint = "https://api.github.com/repos/" + options.repository + "/issues";
  const request = options.request ?? fetch;

  async function list(): Promise<BacklogIssue[]> {
    const token = await options.installationToken();
    if (!token) throw new Error("GitHub Backlog installation token is unavailable");
    const issues: BacklogIssue[] = [];
    for (let page = 1; page <= 100; page += 1) {
      const response = await request(endpoint + "?state=all&per_page=100&page=" + page, {
        headers: {
          authorization: "Bearer " + token,
          accept: "application/vnd.github+json",
        },
        redirect: "error",
        signal: AbortSignal.timeout(15_000),
      });
      if (!response.ok) throw new Error("GitHub Backlog request failed (HTTP " + response.status + ")");
      const payload: unknown = await response.json();
      if (!Array.isArray(payload)) throw new TypeError("Unexpected GitHub backlog response");
      for (const row of payload) {
        if (!row || typeof row !== "object") throw new TypeError("Unexpected GitHub issue");
        if ("pull_request" in row) continue;
        if (!Number.isSafeInteger(row.number) || row.number < 1 ||
          (row.state !== "open" && row.state !== "closed") ||
          (row.state_reason !== null && typeof row.state_reason !== "string") ||
          (row.body !== null && typeof row.body !== "string")) {
          throw new TypeError("Invalid GitHub issue data");
        }
        issues.push({ number: row.number, state: row.state, stateReason: row.state_reason, body: row.body ?? "" });
      }
      if (payload.length < 100) return issues;
    }
    throw new Error("GitHub Backlog pagination limit reached without a complete snapshot");
  }

  return { repository: options.repository.toLowerCase(), list };
}
