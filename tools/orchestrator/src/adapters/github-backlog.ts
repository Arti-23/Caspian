export type BacklogIssue = {
  number: number;
  state: "open" | "closed";
  stateReason: string | null;
  body: string;
  title?: string;
  authorId: number | null;
  authorAssociation: string | null;
};

type BacklogOptions = {
  repository: string;
  installationToken: () => Promise<string>;
  request?: typeof fetch;
};

async function listIssues(endpoint: string, request: typeof fetch, token?: string): Promise<BacklogIssue[]> {
  const issues: BacklogIssue[] = [];
  for (let page = 1; page <= 100; page += 1) {
    const response = await request(endpoint + "?state=all&per_page=100&page=" + page, {
      headers: {
        ...(token ? { authorization: "Bearer " + token } : {}),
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
      issues.push({
        number: row.number, state: row.state, stateReason: row.state_reason, body: row.body ?? "",
        ...(typeof row.title === "string" ? { title: row.title } : {}),
        authorId: row.user && typeof row.user === "object" && "id" in row.user && typeof row.user.id === "number" ? row.user.id : null,
        authorAssociation: typeof row.author_association === "string" ? row.author_association : null,
      });
    }
    if (payload.length < 100) return issues;
  }
  throw new Error("GitHub Backlog pagination limit reached without a complete snapshot");
}

function endpointFor(repository: string): string {
  if (!/^[a-z0-9][a-z0-9-]*\/[a-z0-9_.-]+$/iu.test(repository) || /\/(?:\.|\.\.)$/u.test(repository)) {
    throw new TypeError("Expected a GitHub owner/repository");
  }
  return "https://api.github.com/repos/" + repository + "/issues";
}

export function createPublicGithubBacklog(repository: string) {
  const endpoint = endpointFor(repository);
  return { repository: repository.toLowerCase(), list: () => listIssues(endpoint, fetch) };
}

export function createGithubBacklog(options: BacklogOptions) {
  const endpoint = endpointFor(options.repository);
  const request = options.request ?? fetch;

  async function list(): Promise<BacklogIssue[]> {
    const token = await options.installationToken();
    if (!token) throw new Error("GitHub Backlog installation token is unavailable");
    return listIssues(endpoint, request, token);
  }
  async function closeCompleted(repository: string, issue: string, sha: string, allowed = () => true): Promise<void> {
    if (repository.toLowerCase() !== options.repository.toLowerCase() || !/^[1-9][0-9]*$/u.test(issue) ||
      !/^(?:[a-f0-9]{40}|[a-f0-9]{64})$/u.test(sha)) {
      throw new TypeError("Backlog closure requires its authorized repository, issue and integrated SHA");
    }
    if (!allowed()) throw new Error("Backlog closure is paused");
    const token = await options.installationToken();
    if (!token) throw new Error("GitHub Backlog installation token is unavailable");
    const url = endpoint + "/" + issue;
    const headers = { authorization: "Bearer " + token, accept: "application/vnd.github+json" };
    const current = await request(url, { headers, redirect: "error", signal: AbortSignal.timeout(15_000) });
    if (!current.ok) throw new Error("GitHub Backlog lookup failed (HTTP " + current.status + ")");
    const record = await current.json();
    if (record.number !== Number(issue) || "pull_request" in record) throw new Error("Unexpected GitHub issue");
    if (record.state === "closed" && record.state_reason === "completed") return;
    if (record.state !== "open") throw new Error("Only open issues can be closed as completed");
    if (!allowed()) throw new Error("Backlog closure is paused");
    const closed = await request(url, {
      method: "PATCH", headers: { ...headers, "content-type": "application/json" },
      body: JSON.stringify({ state: "closed", state_reason: "completed" }),
      redirect: "error", signal: AbortSignal.timeout(15_000),
    });
    if (!closed.ok) throw new Error("GitHub Backlog closure failed (HTTP " + closed.status + ")");
    const updated = await closed.json();
    if (updated.number !== Number(issue) || updated.state !== "closed" || updated.state_reason !== "completed") {
      throw new Error("GitHub did not confirm issue closure");
    }
  }

  return { repository: options.repository.toLowerCase(), list, closeCompleted };
}
