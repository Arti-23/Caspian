import assert from "node:assert/strict";
import { test } from "node:test";
import { matchesIssueSnapshot, readAutomaticIssue } from "../tools/orchestrator/src/issue-admission.ts";

test("la admisión automática limita autor, alcance, criterios y dependencias", () => {
  const issue = {
    number: 40, state: "open", stateReason: null, authorId: 78559244, authorAssociation: "OWNER",
    body: ["", "<!-- caspian-auto-ui -->", "## Archivo", "apps/web/src/shared/ui/button.tsx",
      "## Tarea", "Documentar el valor por defecto.", "## Criterios de aceptación",
      "Solo cambia el comentario.", "## Dependencias", "Ninguna"].join("\n"),
  };
  assert.deepEqual(readAutomaticIssue(issue), {
    issue: 40, backlogId: "UI-AUTO-40", paths: ["apps/web/src/shared/ui/button.tsx"], dependencies: [],
    task: "Documentar el valor por defecto.", acceptanceCriteria: "Solo cambia el comentario.",
  });
  assert.equal(readAutomaticIssue({ ...issue, authorId: 777 }), undefined);
  assert.equal(readAutomaticIssue({ ...issue, authorAssociation: "COLLABORATOR" }), undefined);
  assert.equal(readAutomaticIssue({ ...issue, state: "closed" }), undefined);
  for (const body of [
    issue.body.replace("shared/ui/button.tsx", "shared/supabase/server.ts"),
    issue.body.replace("button.tsx", "../supabase/server.ts"),
    issue.body.replace("Ninguna", "AUTO-01 (#1)"),
    issue.body.replace("Solo cambia el comentario.", ""),
    issue.body + "\n## Archivo\nother.ts",
  ]) {
    assert.equal(readAutomaticIssue({ ...issue, body }), undefined);
  }
});

test("un issue editado por terceros, cambiado o cerrado pierde autorización", () => {
  const issue = { state: "OPEN", body: "task", authorAssociation: "OWNER", author: { login: "Arti-23" }, editor: null };
  assert.equal(matchesIssueSnapshot(issue, "task"), true);
  assert.equal(matchesIssueSnapshot({ ...issue, editor: { login: "Arti-23" } }, "task"), true);
  assert.equal(matchesIssueSnapshot({ ...issue, editor: { login: "other" } }, "task"), false);
  assert.equal(matchesIssueSnapshot({ ...issue, state: "CLOSED" }, "task"), false);
  assert.equal(matchesIssueSnapshot({ ...issue, body: "changed" }, "task"), false);
});
