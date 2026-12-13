import type { BacklogIssue } from "./adapters/github-backlog.ts";

export const routineAreas = ["apps/web/src/app/(storefront)/_components/", "apps/web/src/shared/ui/"];

export function readAutomaticIssue(issue: BacklogIssue) {
  const lines = issue.body.split(/\r?\n/u);
  if (issue.state !== "open" || issue.authorId !== 78559244 || issue.authorAssociation !== "OWNER" ||
      lines.find((line) => line.trim())?.trim() !== "<!-- caspian-auto-ui -->") return;

  const sectionNames = ["Archivo", "Tarea", "Criterios de aceptación", "Dependencias"];
  const headings = lines.flatMap((line, index) => line.startsWith("## ") ? [{ name: line.slice(3).trim(), index }] : []);
  if (headings.length !== sectionNames.length || headings.some(({ name }, index) => name !== sectionNames[index])) return;
  const [path, task, acceptanceCriteria, dependencies] = headings.map(({ index }, position) =>
    lines.slice(index + 1, headings[position + 1]?.index ?? lines.length).join("\n").trim());
  if (!path || !routineAreas.some((prefix) => path.startsWith(prefix)) ||
      !/^[a-z0-9_()/.-]+\.tsx?$/u.test(path) || path.split("/").some((segment) => !segment || segment.startsWith(".")) ||
      !task || task.length > 2_000 || !acceptanceCriteria || acceptanceCriteria.length > 2_000 ||
      dependencies?.toLowerCase() !== "ninguna") return;
  return {
    issue: issue.number,
    backlogId: `UI-AUTO-${issue.number}`,
    paths: [path],
    dependencies: [],
    task,
    acceptanceCriteria,
  };
}

export function matchesIssueSnapshot(detail: unknown, body: string): boolean {
  if (!detail || typeof detail !== "object") return false;
  const issue = detail as {
    author?: { login?: string }; editor?: { login?: string } | null; authorAssociation?: string; body?: string; state?: string;
  };
  return issue.state === "OPEN" && issue.body === body && issue.authorAssociation === "OWNER" &&
    issue.author?.login === "Arti-23" && (issue.editor === null || issue.editor?.login === "Arti-23");
}
