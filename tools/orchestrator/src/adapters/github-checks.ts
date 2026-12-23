type Get = <T>(path: string) => Promise<T>;

export async function readDevelopChecks(
  get: Get, repository: string, sha: string, workflowFile = "ci.yml", jobName = "Caspian checks",
): Promise<"passed" | "pending" | "failed"> {
  if (!/^[a-z0-9][a-z0-9-]*\/[a-z0-9_.-]+$/iu.test(repository) ||
    !/^[a-z0-9_.-]+\.ya?ml$/iu.test(workflowFile) || !/^(?:[a-f0-9]{40}|[a-f0-9]{64})$/u.test(sha)) {
    throw new TypeError("Invalid develop check identity");
  }
  const api = "/repos/" + repository + "/actions";
  const { workflow_runs } = await get<{ workflow_runs: {
    id: number; path: string; head_sha: string; head_branch: string; event: string;
    status: string; conclusion: string | null;
  }[] }>(
    api + "/workflows/" + workflowFile + "/runs?branch=develop&event=push&head_sha=" + sha,
  );
  const run = workflow_runs.find((item) => item.path === ".github/workflows/" + workflowFile &&
    item.head_sha === sha && item.head_branch === "develop" && item.event === "push");
  if (run?.status !== "completed") return "pending";
  if (run.conclusion !== "success") return "failed";
  const { jobs } = await get<{ jobs: { name: string; head_sha: string; status: string; conclusion: string | null }[] }>(
    api + "/runs/" + run.id + "/jobs?per_page=100",
  );
  const required = jobs.filter((job) => job.name === jobName && job.head_sha === sha);
  return required.length === 1 && required[0]?.status === "completed" && required[0].conclusion === "success"
    ? "passed" : "failed";
}
