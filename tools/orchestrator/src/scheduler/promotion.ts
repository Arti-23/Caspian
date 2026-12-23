type ReleaseEvidence = {
  repository: string;
  pullRequest: number;
  baseSha: string;
  headSha: string;
  reference: string;
};

type PullRequest = {
  number: number;
  state: string;
  draft: boolean;
  mergeable_state: string;
  head: { ref: string; sha: string; repo: { full_name: string } | null };
  base: { ref: string; sha: string; repo: { full_name: string } };
};

type WorkflowRun = {
  id: number;
  path: string;
  event: string;
  head_sha: string;
  status: string;
  conclusion: string | null;
  pull_requests: { number: number; head: { sha: string }; base: { sha: string } }[];
};

type Options = {
  repository: string;
  pullRequest: number;
  workflowFile: string;
  requiredJob: string;
  authorization?: ReleaseEvidence;
  review?: ReleaseEvidence & { verdict: "pass" | "changes-required"; independent: boolean };
  // Trusted read-only GitHub client for the coordinator. This gate never merges.
  get: <T>(path: string) => Promise<T>;
};

export async function verifyReleasePromotion(options: Options) {
  const { repository, pullRequest, workflowFile, requiredJob, get } = options;
  if (!/^[a-z0-9][a-z0-9-]*\/[a-z0-9_.-]+$/iu.test(repository) ||
    !Number.isSafeInteger(pullRequest) || pullRequest < 1 ||
    !/^[a-z0-9_.-]+\.ya?ml$/iu.test(workflowFile) || !requiredJob.trim()) {
    throw new TypeError("Invalid release promotion configuration");
  }
  const api = "/repos/" + repository;
  const prPath = api + "/pulls/" + pullRequest;
  const pr = await get<PullRequest>(prPath);
  const sameRepo = (name?: string) => name?.toLowerCase() === repository.toLowerCase();
  const validPr = (value: PullRequest) => value.number === pullRequest && value.state === "open" && !value.draft &&
    value.head.ref === "develop" && value.base.ref === "prod" &&
    sameRepo(value.head.repo?.full_name) && sameRepo(value.base.repo.full_name);
  if (!validPr(pr)) return { allowed: false, reasons: ["invalid-source"] } as const;
  const { sha: headSha } = pr.head;
  const { sha: baseSha } = pr.base;
  if (![headSha, baseSha].every((sha) => /^(?:[a-f0-9]{40}|[a-f0-9]{64})$/u.test(sha))) {
    return { allowed: false, reasons: ["invalid-source"] } as const;
  }
  const matches = (evidence?: ReleaseEvidence) => Boolean(evidence?.reference.trim() && sameRepo(evidence.repository) &&
    evidence.pullRequest === pullRequest && evidence.headSha === headSha && evidence.baseSha === baseSha);
  const reasons: string[] = [];
  if (!matches(options.authorization)) reasons.push("release-authorization-required");
  if (!options.review?.independent || options.review.verdict !== "pass" || !matches(options.review)) {
    reasons.push("independent-review-required");
  }
  const runs = await get<{ workflow_runs: WorkflowRun[] }>(
    api + "/actions/workflows/" + workflowFile + "/runs?event=pull_request&per_page=100&head_sha=" + headSha,
  );
  const run = runs.workflow_runs.find((entry) => entry.path === ".github/workflows/" + workflowFile &&
    entry.event === "pull_request" && entry.head_sha === headSha &&
    entry.pull_requests.some((link) => link.number === pullRequest && link.head.sha === headSha && link.base.sha === baseSha));
  if (!run || run.status !== "completed" || run.conclusion !== "success") {
    reasons.push("required-ci-not-passing");
  } else {
    const jobs = await get<{ jobs: { name: string; status: string; conclusion: string | null }[] }>(
      api + "/actions/runs/" + run.id + "/jobs?per_page=100",
    );
    const required = jobs.jobs.filter((job) => job.name === requiredJob);
    if (required.length !== 1 || required[0]?.status !== "completed" || required[0].conclusion !== "success") {
      reasons.push("required-ci-not-passing");
    }
  }
  const current = await get<PullRequest>(prPath);
  if (!validPr(current) || current.head.sha !== headSha || current.base.sha !== baseSha) reasons.push("stale-candidate");
  if (current.mergeable_state !== "clean") reasons.push("github-merge-gates-not-passing");
  return { allowed: reasons.length === 0, reasons, headSha, baseSha };
}
