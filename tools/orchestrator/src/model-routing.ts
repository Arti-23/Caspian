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
  if (task === "githubOperation") return { kind: "script" } as const;
  if (finding === "permission" || finding === "dependency") return { kind: "blocked", reason: finding } as const;
  if (completedAttempts >= maxAttempts) return { kind: "blocked", reason: "attemptLimit" } as const;
  const route = task === "protectedReview" ? task :
    finding === "crossLayer" || finding === "repeatedWithoutEvidence" ? "crossLayerFailure" :
    finding === "localized" && task !== "crossLayerFailure" ? "localizedFailure" : task;
  return { kind: "codex", route, ...modelRouting[route], reason: finding ?? task } as const;
}

type RoutedInvocation = Omit<CodexInvocation, "args"> & {
  permissionProfile: string;
  prompt: string;
};

// The coordinator supplies the sandbox profile and classifies the task and findings.
export async function runRoutedCodex(
  invocation: RoutedInvocation,
  task: Task,
  completedAttempts: number,
  options: { dryRun: boolean; finding?: Finding },
) {
  const selection = selectModel(task, completedAttempts, options.finding);
  if (selection.kind !== "codex") return { selection };
  const { permissionProfile, prompt, ...process } = invocation;
  if (!permissionProfile.trim() || permissionProfile === ":danger-full-access") {
    throw new TypeError("A restricted Codex permission profile is required");
  }
  const result = await runCodexProcess({
    ...process,
    args: [
      "-a", "never", "exec", "--model", selection.model,
      "-c", 'model_reasoning_effort="' + selection.effort + '"',
      "-c", 'default_permissions=' + JSON.stringify(permissionProfile),
      "--ephemeral", "--json", "--", prompt,
    ],
  }, { dryRun: options.dryRun });
  return { selection, result };
}
