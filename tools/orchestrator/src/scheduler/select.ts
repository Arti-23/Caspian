export type ScheduledIssue = {
  id: string;
  state: "proposed" | "ready" | "running" | "reviewing" | "checks" | "merged" | "blocked" | "paused";
  priority: number;
  dependencies: readonly string[];
  paths: readonly string[];
  attempts: number;
  protected: boolean;
};

const activeStates = new Set<ScheduledIssue["state"]>(["running", "reviewing", "checks"]);
export const maxConcurrent = 2;
export const maxAttempts = 4;

export function normalizeScope(paths: readonly string[]): string[] {
  return paths.map((path) => path.toLowerCase()).filter((path) =>
    path.split("/").every((segment) =>
      /^[a-z0-9_.@()[\]-]+$/u.test(segment) &&
      segment !== "." &&
      segment !== ".." &&
      !segment.endsWith("."),
    ),
  );
}

export function overlaps(path: string, other: string): boolean {
  return path === other || path.startsWith(other + "/") || other.startsWith(path + "/");
}

// Input is a reconciled local snapshot. A durable lease must be acquired before launching work.
export function selectIssues(issues: readonly ScheduledIssue[], concurrency = maxConcurrent): string[] {
  if (new Set(issues.map((issue) => issue.id)).size !== issues.length) return [];

  const byId = new Map(issues.map((issue) => [issue.id, issue]));
  const active = issues.filter((issue) => activeStates.has(issue.state));
  const capacity = concurrency - active.length;
  if (capacity <= 0) return [];

  const scopes = new Map(issues.map((issue) => [issue.id, normalizeScope(issue.paths)]));
  const hasScope = (issue: ScheduledIssue) =>
    issue.paths.length > 0 && scopes.get(issue.id)?.length === issue.paths.length;

  if (!active.every(hasScope)) return [];
  const occupied = active.flatMap((issue) => scopes.get(issue.id) ?? []);
  const candidates = issues.filter((issue) =>
    issue.state === "ready" &&
    !issue.protected &&
    Number.isSafeInteger(issue.priority) &&
    Number.isSafeInteger(issue.attempts) &&
    issue.attempts >= 0 &&
    issue.attempts < maxAttempts &&
    hasScope(issue) &&
    issue.dependencies.every((id) => byId.get(id)?.state === "merged"),
  ).sort((left, right) => right.priority - left.priority || left.id.localeCompare(right.id, "en"));

  const selected: string[] = [];
  for (const issue of candidates) {
    const paths = scopes.get(issue.id) ?? [];
    if (paths.some((path) => occupied.some((other) => overlaps(path, other)))) continue;
    selected.push(issue.id);
    occupied.push(...paths);
    if (selected.length === capacity) break;
  }

  return selected;
}
