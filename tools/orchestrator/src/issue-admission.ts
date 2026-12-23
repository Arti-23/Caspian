import type { BacklogIssue } from "./adapters/github-backlog.ts";
import { readDependencies } from "./scheduler/dispatch.ts";
import { normalizeScope } from "./scheduler/select.ts";

export const routineAreas = ["apps/web/src/app/(storefront)/_components/", "apps/web/src/shared/ui/"];

function ownerIssue(issue: BacklogIssue) {
  return issue.state === "open" && issue.authorId === 78559244 && issue.authorAssociation === "OWNER";
}

export function readTicket(issue: BacklogIssue) {
  if (!ownerIssue(issue)) return;
  const lines = issue.body.split(/\r?\n/u);
  const headings = lines.flatMap((line, index) => {
    const match = /^(#{1,6})\s+(.+?)\s*#*$/u.exec(line.trim());
    return match ? [{ depth: match[1]!.length, name: match[2]!.replace(/:$/u, "").toLowerCase().normalize("NFC"), index }] : [];
  });
  const criteria = headings.filter(({ name }) =>
    /^(?:criterios de aceptaci[oó]n|acceptance criteria)$/u.test(name));
  const prerequisites = headings.filter(({ name }) => /^(?:dependencias|dependencies)$/u.test(name));
  if (criteria.length !== 1 || prerequisites.length > 1) return;
  const start = criteria[0]!.index;
  const end = headings.find(({ index, depth }) => index > start && depth <= criteria[0]!.depth)?.index ?? lines.length;
  const acceptanceCriteria = lines.slice(start + 1, end).join("\n").trim();
  const task = [...lines.slice(0, start), ...lines.slice(end)]
    .join("\n").replace(/<!--[^]*?-->/gu, "").trim();
  if (!acceptanceCriteria || (!task && !issue.title?.trim())) return;
  if (task.length > 16_000 || acceptanceCriteria.length > 8_000) return { block: "ticket-too-long" } as const;
  const prerequisite = prerequisites[0];
  const block = prerequisite ? lines.slice(prerequisite.index + 1,
    headings.find(({ index, depth }) => index > prerequisite.index && depth <= prerequisite.depth)?.index ?? lines.length)
    .join("\n").trim() : "";
  const noDependencies = !block || /^none\.?$/iu.test(block) ||
    (/^(?:ninguna nueva|no new dependencies)(?:[.!]|$)/iu.test(block) && !/[#\n]/u.test(block));
  const dependencies = noDependencies ? [] : readDependencies("## Dependencias\n" + block);
  if (!dependencies || dependencies.some((item) => item.issue === issue.number)) {
    return { block: "unverified-dependencies" } as const;
  }
  const priority = /^Prioridad propuesta:\s*P([0-9])\b/mu.exec(issue.body)?.[1] ?? "1";
  return {
    issue: issue.number, backlogId: `UI-AUTO-${issue.number}`, task: [issue.title, task].filter(Boolean).join("\n\n"),
    acceptanceCriteria, dependencies, priority,
  };
}

export function routineTicketPath(path: string): boolean {
  if (normalizeScope([path])[0] !== path || !/\.tsx?$/u.test(path) ||
      path.split("/").some((segment) => segment.startsWith(".")) ||
      /(?:^|\/)(?:route|[^/]*actions?)\.tsx?$/u.test(path)) return false;
  if (routineAreas.some((prefix) => path.startsWith(prefix))) return true;
  if (/^apps\/web\/src\/shared\/cart\/(cart|use-cart)\.ts$/u.test(path)) return true;
  return path.startsWith("apps/web/src/app/(storefront)/");
}

export function readAutomaticIssue(issue: BacklogIssue) {
  const lines = issue.body.split(/\r?\n/u);
  if (!ownerIssue(issue) ||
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

export function matchesIssueSnapshot(detail: unknown, body: string, title?: string, state = "OPEN"): boolean {
  if (!detail || typeof detail !== "object") return false;
  const issue = detail as {
    author?: { login?: string }; editor?: { login?: string } | null; authorAssociation?: string;
    body?: string; title?: string; state?: string;
  };
  return issue.state === state && issue.body === body && (title === undefined || issue.title === title) &&
    issue.authorAssociation === "OWNER" &&
    issue.author?.login === "Arti-23" && (issue.editor === null || issue.editor?.login === "Arti-23");
}
