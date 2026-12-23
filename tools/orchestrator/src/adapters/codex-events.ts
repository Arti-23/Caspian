export type CodexUsage = {
  inputTokens: number;
  cachedInputTokens: number;
  outputTokens: number;
};

export type CodexTurn =
  | { status: "completed"; usage: CodexUsage; message?: string }
  | { status: "failed" | "unmeasured" };

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isTokenCount(value: unknown): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) && value >= 0;
}

// A single exec must yield exactly one completed turn before accounting can use it.
export function readCodexTurn(jsonl: string, exitCode: number | null): CodexTurn {
  if (exitCode !== 0) return { status: "failed" };

  let usage: CodexUsage | undefined;
  let message: string | undefined;

  for (const line of jsonl.split(/\r?\n/u)) {
    if (!line.trim()) continue;

    let event: unknown;
    try {
      event = JSON.parse(line);
    } catch {
      return { status: "unmeasured" };
    }

    if (!isRecord(event) || typeof event.type !== "string") {
      return { status: "unmeasured" };
    }
    if (event.type === "turn.failed" || event.type === "error") {
      return { status: "failed" };
    }
    if (event.type === "item.completed" && isRecord(event.item) &&
      event.item.type === "agent_message" && typeof event.item.text === "string") {
      message = event.item.text.trim().slice(0, 8_000);
    }
    if (event.type !== "turn.completed") continue;
    if (usage || !isRecord(event.usage)) return { status: "unmeasured" };

    const { input_tokens: input, cached_input_tokens: cached, output_tokens: output } = event.usage;
    if (!isTokenCount(input) || !isTokenCount(cached) || !isTokenCount(output) || cached > input) {
      return { status: "unmeasured" };
    }

    usage = { inputTokens: input, cachedInputTokens: cached, outputTokens: output };
  }

  return usage ? { status: "completed", usage, ...(message ? { message } : {}) } : { status: "unmeasured" };
}
