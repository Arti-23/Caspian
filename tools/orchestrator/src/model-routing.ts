import { runCodexProcess, type CodexInvocation } from "./adapters/codex-process.ts";
import { maxAttempts } from "./scheduler/select.ts";

export const modelRouting = {
  bounded: { model: "gpt-6.2-sol", effort: "low" },
  implementation: { model: "gpt-6.2-sol", effort: "medium" },
  localizedFailure: { model: "gpt-6.2-sol", effort: "high" },
  crossLayerFailure: { model: "gpt-6.2-astra", effort: "medium" },
  protectedReview: { model: "gpt-6.2-astra", effort: "medium" },
} as const;

type Task = keyof typeof modelRouting | "githubOperation";
type Finding = "localized" | "crossLayer" | "repeatedWithoutEvidence" | "permission" | "dependency";

export function selectModel(task: Task, completedAttempts: number, finding?: Finding) {
  if (!Number.isSafeInteger(completedAttempts) || completedAttempts < 0) {
    throw new RangeError("Invalid attempt count");
  }
  if (finding === "permission" || finding === "dependency") return { kind: "blocked", reason: finding } as const;
  if (completedAttempts >= maxAttempts) return { kind: "blocked", reason: "attemptLimit" } as const;
  if (task === "githubOperation") return { kind: "script" } as const;
  const route = task === "protectedReview" ? task :
    finding === "crossLayer" || finding === "repeatedWithoutEvidence" ? "crossLayerFailure" :
    finding === "localized" && task !== "crossLayerFailure" ? "localizedFailure" : task;
  return { kind: "codex", route, ...modelRouting[route], reason: finding ?? task } as const;
}

type RoutedInvocation = Omit<CodexInvocation, "args"> & { prompt: string };

// The coordinator admits the task and classifies its role and findings.
export async function runRoutedCodex(
  invocation: RoutedInvocation,
  task: Task,
  completedAttempts: number,
  options: { dryRun: boolean; finding?: Finding; run?: typeof runCodexProcess },
) {
  const selection = selectModel(task, completedAttempts, options.finding);
  if (selection.kind !== "codex") return { selection };
  const { prompt, ...process } = invocation;
  const sandbox = task === "implementation" ? "workspace-write" : "read-only";
  const result = await (options.run ?? runCodexProcess)({
    ...process,
    readOnlyCheckout: sandbox === "read-only",
    args: [
      "-a", "never", "exec", "--model", selection.model,
      "-c", 'model_reasoning_effort="' + selection.effort + '"',
      "-c", "forced_login_method=chatgpt", "--sandbox", sandbox,
      "--ephemeral", "--json", "--", prompt,
    ],
  }, { dryRun: options.dryRun });
  return { selection, result };
}
